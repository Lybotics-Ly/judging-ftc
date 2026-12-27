<?php

use App\Models\Event;
use App\Models\TeamNote;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function assistantFor(Event $event): User
{
    $assistant = User::factory()->assistant()->create();
    $event->users()->attach($assistant);

    return $assistant;
}

/** @return array<string, mixed> */
function queueEvent(int $teams = 3, int $rooms = 2): array
{
    $data = judgingEvent(teams: $teams);
    $data['event']->update(['judging_rooms' => $rooms]);
    $data['teams'] = collect($data['teams'])->sortBy('team_number')->values()->all();

    return [...$data, 'assistant' => assistantFor($data['event']), 'url' => "/queue/events/{$data['event']->id}"];
}

/** @return list<array{int, string, int|null}> */
function queueState(User $user): array
{
    $queue = [];
    test()->actingAs($user)->get('/queue')->assertInertia(function (Assert $page) use (&$queue) {
        $queue = $page->toArray()['props']['queue']['teams'];
    });

    return array_map(fn (array $team): array => [$team['id'], $team['status'], $team['room']], $queue);
}

test('an assistant lands on the queue and cannot open anything else', function () {
    $data = queueEvent();
    $this->actingAs($data['assistant']);

    $this->get('/dashboard')->assertRedirect('/queue');
    $this->get('/queue')->assertInertia(fn (Assert $page) => $page->component('queue/index')->has('queue.teams', 3)->where('queue.rooms', 2));

    foreach (['/scoring', '/events', '/teams', '/awards', '/users', '/deliberation', '/deliberation/overview'] as $url) {
        $this->get($url)->assertForbidden();
    }
});

test('a team goes from the queue to a room and then finishes', function () {
    $data = queueEvent();
    [$first, $second, $third] = array_column($data['teams'], 'id');
    $this->actingAs($data['assistant']);

    $this->put("{$data['url']}/teams/{$first}", ['status' => 'in_room', 'room' => 1])->assertSessionHasNoErrors();
    $this->put("{$data['url']}/teams/{$second}", ['status' => 'in_room', 'room' => 1])->assertSessionHasErrors('queue');
    $this->put("{$data['url']}/teams/{$second}", ['status' => 'in_room', 'room' => 3])->assertSessionHasErrors('queue');
    $this->put("{$data['url']}/teams/{$first}", ['status' => 'in_room', 'room' => 2])->assertSessionHasErrors('queue');
    $this->put("{$data['url']}/teams/{$first}", ['status' => 'done'])->assertSessionHasNoErrors();
    $this->put("{$data['url']}/teams/{$second}", ['status' => 'in_room', 'room' => 1])->assertSessionHasNoErrors();

    expect(queueState($data['assistant']))->toBe([[$first, 'done', 1], [$second, 'in_room', 1], [$third, 'waiting', null]]);
});

test('an absent team rejoins at the end and a team taken out of a room goes first', function () {
    $data = queueEvent();
    [$first, $second, $third] = array_column($data['teams'], 'id');
    $this->actingAs($data['assistant']);

    $this->put("{$data['url']}/teams/{$first}", ['status' => 'absent'])->assertSessionHasNoErrors();
    $this->put("{$data['url']}/teams/{$first}", ['status' => 'waiting'])->assertSessionHasNoErrors();
    expect(array_column(queueState($data['assistant']), 0))->toBe([$second, $third, $first]);

    $this->put("{$data['url']}/teams/{$third}", ['status' => 'in_room', 'room' => 1]);
    $this->put("{$data['url']}/teams/{$third}", ['status' => 'waiting'])->assertSessionHasNoErrors();
    expect(array_column(queueState($data['assistant']), 0))->toBe([$third, $second, $first]);
});

test('waiting teams can be reordered', function () {
    $data = queueEvent();
    [$first, $second, $third] = array_column($data['teams'], 'id');
    $this->actingAs($data['assistant']);

    $this->put("{$data['url']}/teams/{$third}/position", ['direction' => 'first'])->assertSessionHasNoErrors();
    $this->put("{$data['url']}/teams/{$first}/position", ['direction' => 'down'])->assertSessionHasNoErrors();

    expect(array_column(queueState($data['assistant']), 0))->toBe([$third, $second, $first]);
});

test('a room with a team cannot be removed', function () {
    $data = queueEvent();
    $this->actingAs($data['assistant']);
    $this->put("{$data['url']}/teams/{$data['teams'][0]->id}", ['status' => 'in_room', 'room' => 2]);

    $this->put("{$data['url']}/rooms", ['rooms' => 1])->assertSessionHasErrors('queue');
    $this->put("{$data['url']}/rooms", ['rooms' => 5])->assertSessionHasNoErrors();

    expect($data['event']->refresh()->judging_rooms)->toBe(5);
});

test('notes are shared, and only their author or an admin deletes them', function () {
    $data = queueEvent();
    $team = $data['teams'][0];
    $this->actingAs($data['assistant'])->post("{$data['url']}/teams/{$team->id}/notes", ['body' => 'Missing portfolio'])->assertSessionHasNoErrors();
    $note = TeamNote::query()->sole();

    $this->actingAs(assistantFor($data['event']))->get('/queue')
        ->assertInertia(fn (Assert $page) => $page->where('queue.teams.0.notes.0.body', 'Missing portfolio')->where('queue.teams.0.notes.0.can_delete', false));
    $this->delete("/queue/notes/{$note->id}")->assertForbidden();
    $this->actingAs(adminFor(judgingEvent()['event']))->delete("/queue/notes/{$note->id}")->assertForbidden();
    $this->actingAs(adminFor($data['event'], canDeliberate: false))->delete("/queue/notes/{$note->id}")->assertSessionHasNoErrors();

    expect(TeamNote::query()->count())->toBe(0);
});

test('people outside the event cannot touch its queue', function () {
    $data = queueEvent();
    $team = $data['teams'][0];

    foreach ([assistantFor(judgingEvent()['event']), adminFor(judgingEvent()['event']), $data['judge']] as $person) {
        $this->actingAs($person);
        $this->put("{$data['url']}/rooms", ['rooms' => 1])->assertForbidden();
        $this->put("{$data['url']}/teams/{$team->id}", ['status' => 'absent'])->assertForbidden();
        $this->post("{$data['url']}/teams/{$team->id}/notes", ['body' => 'x'])->assertForbidden();
    }

    $data['event']->update(['is_active' => false]);
    $this->actingAs($data['assistant'])->put("{$data['url']}/rooms", ['rooms' => 1])->assertForbidden();
});

test('an admin creates assistants and cannot give them deliberation access', function () {
    $data = queueEvent();
    $this->actingAs(adminFor($data['event']));

    $this->post('/users', ['name' => 'Sara', 'email' => 'sara@example.com', 'role' => 'assistant', 'password' => 'password', 'password_confirmation' => 'password'])->assertSessionHasNoErrors();
    $this->patch("/events/{$data['event']->id}/people/{$data['assistant']->id}", ['can_deliberate' => true])->assertUnprocessable();

    expect(User::query()->where('email', 'sara@example.com')->sole()->isAssistant())->toBeTrue();
});
