<?php

use App\Enums\EventStatus;
use App\Models\Score;
use App\Models\ScoreRevision;
use Inertia\Testing\AssertableInertia as Assert;

function reviewUrl(array $data, string $action): string
{
    return "/deliberation/awards/{$data['award']->id}/teams/{$data['teams'][0]->id}/judges/{$data['judge']->id}/{$action}";
}

function deliberationUrl(array $data): string
{
    return "/deliberation?event={$data['event']->id}&award={$data['award']->id}";
}

test('an admin edits a judge\'s scores and the change is in the history', function () {
    $data = judgingEvent();
    [$first, $second] = array_column($data['criteria'], 'id');
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);
    $admin = adminFor($data['event']);

    $this->actingAs($admin)
        ->put(reviewUrl($data, 'scores'), ['scores' => [$first => 9, $second => 5], 'known' => [$first => 5, $second => 5]])
        ->assertSessionHasNoErrors();

    $this->get(deliberationUrl($data))->assertInertia(fn (Assert $page) => $page
        ->where('award.rankings.0.judges.0.scores', [$first => 9, $second => 5])
        ->has('award.history', 2)
        ->where('award.history.0.action', 'edited')
        ->where('award.history.0.editor', $admin->name)
        ->where('award.history.0.judge', $data['judge']->name)
        ->where('award.history.0.changes', [['name' => $data['criteria'][0]->name, 'from' => 5, 'to' => 9]])
        ->where('award.history.1.action', 'submitted'));

    $this->actingAs($data['judge'])->get('/scoring')->assertInertia(fn (Assert $page) => $page->where('notices.0.type', 'changed'));
});

test('an admin cannot overwrite scores that changed after the page was opened', function () {
    $data = judgingEvent();
    [$first, $second] = array_column($data['criteria'], 'id');
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);

    $this->actingAs(adminFor($data['event']))
        ->put(reviewUrl($data, 'scores'), ['scores' => [$first => 9, $second => 5], 'known' => [$first => 4, $second => 5]])
        ->assertSessionHasErrors('scores');

    expect(Score::query()->pluck('score')->all())->toBe([5, 5]);
});

test('a sheet that is sent back leaves the ranking until the judge submits again', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);
    $admin = adminFor($data['event']);

    $this->actingAs($admin)->post(reviewUrl($data, 'send-back'), ['note' => 'Look at the sensors again'])->assertSessionHasNoErrors();
    $this->get(deliberationUrl($data))->assertInertia(fn (Assert $page) => $page
        ->has('award.rankings', 0)
        ->where('award.returned_sheets.0.note', 'Look at the sensors again'));

    $this->actingAs($data['judge'])->get('/scoring')->assertInertia(fn (Assert $page) => $page
        ->where('scores.0.is_submitted', false)
        ->where('notices.0.type', 'returned')
        ->where('notices.0.note', 'Look at the sensors again'));

    $this->postJson('/scoring', ['judge_id' => $data['judge']->id, 'sheets' => [[
        'award_id' => $data['award']->id,
        'team_id' => $data['teams'][0]->id,
        'submit' => true,
        'scores' => array_combine(array_column($data['criteria'], 'id'), [7, 5]),
        'known' => [],
    ]]])->assertJsonPath('results.0.status', 'saved');

    $this->get('/scoring')->assertInertia(fn (Assert $page) => $page->has('notices', 0));
    $this->actingAs($admin)->get(deliberationUrl($data))->assertInertia(fn (Assert $page) => $page
        ->has('award.rankings', 1)
        ->has('award.returned_sheets', 0)
        ->has('award.history', 3)
        ->where('award.history.0.changes.0.to', 7));
});

test('scores cannot be changed or sent back when the award or judge is closed', function (Closure $close, string $action) {
    $data = judgingEvent();
    $ids = array_column($data['criteria'], 'id');
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);
    $close($data);
    $this->actingAs(adminFor($data['event']));

    ($action === 'scores'
        ? $this->put(reviewUrl($data, 'scores'), ['scores' => array_combine($ids, [9, 9]), 'known' => array_combine($ids, [5, 5])])
        : $this->post(reviewUrl($data, 'send-back')))->assertSessionHasErrors('scores');

    expect(Score::query()->whereNotNull('submitted_at')->pluck('score')->all())->toBe([5, 5])
        ->and(ScoreRevision::query()->count())->toBe(0);
})->with([
    'edit a locked award' => [fn (array $data) => $data['award']->update(['is_locked' => true]), 'scores'],
    'send back a locked award' => [fn (array $data) => $data['award']->update(['is_locked' => true]), 'send-back'],
    'send back after judging' => [fn (array $data) => $data['event']->update(['status' => EventStatus::Deliberation]), 'send-back'],
    'send back to an unassigned judge' => [fn (array $data) => $data['award']->judges()->detach(), 'send-back'],
]);

test('only people who can deliberate change scores', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);

    foreach ([adminFor($data['event'], canDeliberate: false), adminFor(judgingEvent()['event']), $data['judge']] as $person) {
        $this->actingAs($person)->put(reviewUrl($data, 'scores'), [])->assertForbidden();
        $this->actingAs($person)->post(reviewUrl($data, 'send-back'))->assertForbidden();
    }
});
