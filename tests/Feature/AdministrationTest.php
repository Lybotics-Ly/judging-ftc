<?php

use App\Enums\UserRole;
use App\Models\Award;
use App\Models\AwardTemplate;
use App\Models\CriterionTemplate;
use App\Models\Event;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;

function templateWithCriteria(): AwardTemplate
{
    $template = AwardTemplate::factory()->create();
    CriterionTemplate::factory()->for($template)->create(['weight' => 60, 'display_order' => 1]);
    CriterionTemplate::factory()->for($template)->create(['weight' => 40, 'display_order' => 2]);

    return $template;
}

function templatePayload(AwardTemplate $template, array $overrides = []): array
{
    return [
        ...$template->only(['name', 'code', 'description', 'is_ranked', 'is_hierarchical', 'is_active', 'display_order']),
        'criteria' => $template->criteriaTemplates()->get()->map(fn (CriterionTemplate $criterion) => $criterion->only(['id', 'name', 'description', 'weight', 'max_score']))->all(),
        ...$overrides,
    ];
}

test('every admin page opens with seeded data', function () {
    $this->seed(DatabaseSeeder::class);
    $this->actingAs(User::query()->where('role', UserRole::SuperAdmin)->sole());
    $event = Event::query()->firstOrFail();
    $award = $event->awards()->firstOrFail();

    foreach ([
        '/dashboard', '/settings/data', '/events', '/events/create', "/events/{$event->id}/edit", "/events/{$event->id}/judge-assignments",
        '/teams?sort=team_name&direction=desc&search=LYBOTICS', '/teams/create', '/teams/'.Team::query()->firstOrFail()->id.'/edit',
        '/awards?status=open', '/awards/create', "/awards/{$award->id}/edit",
        '/award-templates', '/award-templates/create', "/award-templates/{$award->award_template_id}/edit",
        '/users?role=judge', '/users/create', '/users/'.User::query()->firstOrFail()->id.'/edit',
        "/deliberation?event={$event->id}&award={$award->id}", '/deliberation/overview',
    ] as $url) {
        $this->get($url)->assertOk();
    }
});

test('only super admins create, delete and restore events', function () {
    $payload = ['name' => 'Libya Championship', 'code' => 'LY-1', 'event_date' => '2027-02-01', 'status' => 'planning', 'is_active' => true];
    $this->actingAs(User::factory()->admin()->create())->post('/events', $payload)->assertForbidden();

    $this->actingAs(User::factory()->superAdmin()->create())->post('/events', $payload)->assertSessionHasNoErrors();
    $event = Event::query()->sole();

    $this->delete("/events/{$event->id}/force")->assertConflict();
    $this->delete("/events/{$event->id}")->assertRedirect('/events');
    $this->post("/events/{$event->id}/restore")->assertRedirect();
    expect($event->refresh()->trashed())->toBeFalse();
});

test('an admin cannot open an event they are not part of', function () {
    $event = Event::factory()->create();

    $this->actingAs(User::factory()->admin()->create());
    $this->get("/events/{$event->id}/edit")->assertForbidden();
    $this->put("/events/{$event->id}/judge-assignments")->assertForbidden();
});

test('awards are added from templates once', function () {
    $template = templateWithCriteria();
    $event = Event::factory()->create();
    $this->actingAs(adminFor($event));

    $this->post("/events/{$event->id}/awards", ['template_ids' => [$template->id]]);
    $this->post("/events/{$event->id}/awards", ['template_ids' => [$template->id]]);

    expect($event->awards()->sole()->criteria()->count())->toBe(2);
});

test('judges are assigned and removed in bulk', function () {
    $data = judgingEvent();
    $data['award']->judges()->detach();
    $url = "/events/{$data['event']->id}/judge-assignments";
    $payload = ['award_ids' => [$data['award']->id], 'judge_ids' => [$data['judge']->id]];
    $this->actingAs(adminFor($data['event']));

    $this->put($url, [...$payload, 'assigned' => true])->assertSessionHasNoErrors();
    $this->put($url, [...$payload, 'assigned' => true])->assertSessionHasNoErrors();
    expect($data['award']->judges()->count())->toBe(1);

    $this->put($url, [...$payload, 'judge_ids' => [User::factory()->judge()->create()->id], 'assigned' => true])->assertSessionHasErrors('judge_ids.0');
    $this->put($url, [...$payload, 'award_ids' => [Award::factory()->create()->id], 'assigned' => true])->assertSessionHasErrors('award_ids.0');

    $this->put($url, [...$payload, 'assigned' => false])->assertSessionHasNoErrors();
    expect($data['award']->judges()->count())->toBe(0);
});

test('removing a judge from an event removes their award assignments and keeps their scores', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);

    $this->actingAs(adminFor($data['event']))->delete("/events/{$data['event']->id}/people/{$data['judge']->id}")->assertRedirect();

    expect($data['award']->judges()->count())->toBe(0)->and(Score::query()->count())->toBe(2);
});

test('an admin cannot give themselves deliberation access', function () {
    $event = Event::factory()->create();
    $admin = adminFor($event, canDeliberate: false);

    $this->actingAs($admin)->patch("/events/{$event->id}/people/{$admin->id}", ['can_deliberate' => true])->assertForbidden();

    expect($admin->canDeliberate($event))->toBeFalse();
});

test('editing a team keeps events the admin cannot see', function () {
    [$mine, $other] = Event::factory(2)->create();
    $team = Team::factory()->forEvent($mine)->forEvent($other)->create();
    $extra = Event::factory()->create();
    $admin = adminFor($mine);
    $extra->users()->attach($admin);

    $this->actingAs($admin)->put("/teams/{$team->id}", [
        ...$team->only(['team_number', 'team_name', 'is_rookie']),
        'event_ids' => [$extra->id],
    ])->assertSessionHasNoErrors();

    expect($team->events()->pluck('events.id')->sort()->values()->all())->toBe([$other->id, $extra->id]);
});

test('template weights must add up to 100', function () {
    $template = templateWithCriteria();
    $payload = templatePayload($template);
    $payload['criteria'][0]['weight'] = 50;

    $this->actingAs(User::factory()->admin()->create())->put("/award-templates/{$template->id}", $payload)->assertSessionHasErrors('criteria');
});

test('changing template wording keeps scores', function () {
    $template = templateWithCriteria();
    $data = judgingEvent();
    $award = $template->cloneForEvent($data['event']);
    submitScores($data['judge'], $data['teams'][0], $award->criteria()->get()->all(), [5, 5]);
    $payload = templatePayload($template, ['name' => 'Renamed']);
    $payload['criteria'][0]['name'] = 'Clearer wording';

    $this->actingAs(User::factory()->admin()->create())->put("/award-templates/{$template->id}", $payload)->assertSessionHasNoErrors();

    expect($award->refresh()->name)->toBe('Renamed')
        ->and($award->activeCriteria()->first()->name)->toBe('Clearer wording')
        ->and(Score::query()->count())->toBe(2);
});

test('changing template scoring needs confirmation, resets open awards and skips finalized ones', function () {
    $template = templateWithCriteria();
    $data = judgingEvent();
    $open = $template->cloneForEvent($data['event']);
    $final = $template->cloneForEvent($data['event'], ['is_locked' => true, 'is_finalized' => true]);
    submitScores($data['judge'], $data['teams'][0], $open->criteria()->get()->all(), [5, 5]);
    submitScores($data['judge'], $data['teams'][0], $final->criteria()->get()->all(), [5, 5]);
    $payload = templatePayload($template);
    $payload['criteria'][0]['weight'] = 50;
    $payload['criteria'][1]['weight'] = 50;

    $this->actingAs(User::factory()->admin()->create())->put("/award-templates/{$template->id}", [...$payload, 'confirm_reset' => true])->assertSessionHasErrors('criteria');

    $this->actingAs(adminFor($data['event']));
    $this->put("/award-templates/{$template->id}", $payload)->assertSessionHasErrors('confirm_reset');
    expect(Score::query()->count())->toBe(4);

    $this->put("/award-templates/{$template->id}", [...$payload, 'confirm_reset' => true])->assertSessionHasNoErrors();
    expect($open->scores()->count())->toBe(0)
        ->and($open->activeCriteria()->pluck('weight')->all())->toBe(['50.00', '50.00'])
        ->and($final->scores()->count())->toBe(2)
        ->and($final->activeCriteria()->pluck('weight')->all())->toBe(['60.00', '40.00']);
});

test('admins manage judges but not other admins', function () {
    $judge = User::factory()->judge()->create();
    $other = User::factory()->admin()->create();
    $this->actingAs(User::factory()->admin()->create());
    $payload = ['name' => 'New', 'email' => 'New@Example.com', 'password' => 'password', 'password_confirmation' => 'password'];

    $this->post('/users', [...$payload, 'role' => 'super_admin'])->assertSessionHasErrors('role');
    $this->post('/users', [...$payload, 'role' => 'judge'])->assertSessionHasNoErrors();
    expect(User::query()->where('email', 'new@example.com')->sole()->role)->toBe(UserRole::Judge);

    $this->put("/users/{$judge->id}", ['name' => 'Renamed', 'email' => $judge->email, 'role' => 'judge'])->assertSessionHasNoErrors();
    expect($judge->refresh()->name)->toBe('Renamed');

    $this->get("/users/{$other->id}/edit")->assertForbidden();
    $this->put("/users/{$other->id}", ['name' => 'x', 'email' => 'x@example.com', 'role' => 'judge'])->assertForbidden();
    $this->delete("/users/{$other->id}")->assertForbidden();
});

test('a super admin cannot delete or demote themselves', function () {
    $user = User::factory()->superAdmin()->create();
    $this->actingAs($user);

    $this->delete("/users/{$user->id}")->assertForbidden();
    $this->put("/users/{$user->id}", ['name' => $user->name, 'email' => $user->email, 'role' => 'judge'])->assertSessionHasErrors('role');
});

test('judges can be added to every award of an event at once', function () {
    $data = judgingEvent();
    $judges = User::factory(2)->judge()->create();

    $this->actingAs(adminFor($data['event']))
        ->post('/users/assign-awards', ['user_ids' => $judges->modelKeys(), 'event_id' => $data['event']->id])
        ->assertSessionHasNoErrors();

    expect($data['award']->judges()->count())->toBe(3)->and($data['event']->judges()->count())->toBe(3);
});
