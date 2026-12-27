<?php

use App\Enums\EventStatus;
use App\Enums\ScoreAction;
use App\Models\Award;
use App\Models\Criterion;
use App\Models\Score;
use App\Models\ScoreRevision;
use App\Models\Team;
use App\Models\User;
use App\Services\ScoreSheetService;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

/** @param array<int, int|float|null> $values @param array<string, mixed> $overrides */
function sheet(array $data, Team $team, array $values, bool $submit = false, array $overrides = []): array
{
    return [
        'award_id' => $data['award']->id,
        'team_id' => $team->id,
        'submit' => $submit,
        'scores' => array_combine(array_column($data['criteria'], 'id'), $values),
        'known' => [],
        ...$overrides,
    ];
}

/** @param list<array<string, mixed>> $sheets */
function sync(User $judge, array $sheets): TestResponse
{
    return test()->actingAs($judge)->postJson('/scoring', ['judge_id' => $judge->id, 'sheets' => $sheets]);
}

test('a judge gets every open award, team and own score at once', function () {
    $data = judgingEvent(teams: 3);
    Award::factory()->for($data['event'])->create();
    Award::factory()->for($data['event'])->create(['is_locked' => true])->judges()->attach($data['judge']);
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 6]);
    submitScores(judgeFor($data['award']), $data['teams'][0], $data['criteria'], [1, 1]);

    $this->actingAs($data['judge'])->get('/scoring')
        ->assertInertia(fn (Assert $page) => $page
            ->component('scoring/index')
            ->has('events', 1)
            ->has('events.0.teams', 3)
            ->has('events.0.awards', 1)
            ->has('events.0.awards.0.criteria', 2)
            ->has('scores', 2)
            ->where('scores.0.score', 5)
            ->where('scores.0.is_submitted', true));
});

test('events that are not open for judging are not sent', function () {
    $data = judgingEvent();
    $data['event']->update(['is_active' => false]);

    $this->actingAs($data['judge'])->get('/scoring')->assertInertia(fn (Assert $page) => $page->has('events', 0)->has('scores', 0));
});

test('a draft can be saved, changed, cleared and then submitted', function () {
    $data = judgingEvent();
    $team = $data['teams'][0];

    sync($data['judge'], [sheet($data, $team, [7, 4])])->assertOk()->assertJsonPath('results.0.status', 'saved');
    sync($data['judge'], [sheet($data, $team, [0, null])])->assertJsonPath('results.0.status', 'saved');
    expect(Score::query()->pluck('score')->all())->toBe([0]);

    sync($data['judge'], [sheet($data, $team, [0, 10], submit: true)])->assertJsonPath('results.0.status', 'saved');
    expect(Score::query()->whereNotNull('submitted_at')->pluck('score')->all())->toBe([0, 10]);
});

test('a draft never replaces submitted scores', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);

    sync($data['judge'], [sheet($data, $data['teams'][0], [9, 9])])->assertJsonPath('results.0.status', 'rejected');

    expect(Score::query()->pluck('score')->all())->toBe([5, 5])
        ->and(Score::query()->whereNull('submitted_at')->count())->toBe(0);
});

test('a judge can edit submitted scores and every version is recorded', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);

    sync($data['judge'], [sheet($data, $data['teams'][0], [5, 9], submit: true)])->assertJsonPath('results.0.status', 'saved');
    sync($data['judge'], [sheet($data, $data['teams'][0], [5, 9], submit: true)])->assertJsonPath('results.0.status', 'saved');

    expect(Score::query()->whereNotNull('submitted_at')->pluck('score')->all())->toBe([5, 9])
        ->and(ScoreRevision::query()->orderBy('id')->get()->map(fn (ScoreRevision $revision): array => [$revision->action, array_column($revision->scores, 'score'), $revision->changed_by])->all())
        ->toBe([
            [ScoreAction::Submitted, [5, 5], $data['judge']->id],
            [ScoreAction::Edited, [5, 9], $data['judge']->id],
        ]);
});

test('an edit is refused after the award is locked', function () {
    $data = judgingEvent();
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);
    $data['award']->update(['is_locked' => true]);

    sync($data['judge'], [sheet($data, $data['teams'][0], [9, 9], submit: true)])->assertJsonPath('results.0.status', 'rejected');

    expect(Score::query()->pluck('score')->all())->toBe([5, 5]);
});

test('a judge edit made before an admin edit is a conflict', function () {
    $data = judgingEvent();
    [$first, $second] = array_column($data['criteria'], 'id');
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [5, 5]);
    app(ScoreSheetService::class)->edit(adminFor($data['event']), $data['award'], $data['teams'][0], $data['judge'], [$first => 8], []);

    sync($data['judge'], [sheet($data, $data['teams'][0], [6, 5], submit: true, overrides: ['known' => [$first => [5], $second => [5]]])])
        ->assertJsonPath('results.0.status', 'conflict');

    expect(Score::query()->pluck('score')->all())->toBe([8, 5]);
});

test('repeating a submission that already arrived succeeds, even after the award is locked', function () {
    $data = judgingEvent();
    $sheets = [sheet($data, $data['teams'][0], [5, 6], submit: true)];

    sync($data['judge'], $sheets)->assertJsonPath('results.0.status', 'saved');
    $data['award']->update(['is_locked' => true]);
    sync($data['judge'], $sheets)->assertJsonPath('results.0.status', 'saved');

    expect(Score::query()->count())->toBe(2);
});

test('one refused sheet does not block the others', function () {
    $data = judgingEvent();
    $locked = judgingEvent();
    $locked['award']->update(['is_locked' => true]);

    sync($data['judge'], [
        sheet($locked, $locked['teams'][0], [5, 5]),
        sheet($data, $data['teams'][0], [5, null], submit: true),
        sheet($data, $data['teams'][1], [5, 5], submit: true),
    ])
        ->assertJsonPath('results.0.status', 'rejected')
        ->assertJsonPath('results.1.status', 'rejected')
        ->assertJsonPath('results.2.status', 'saved');

    expect(Score::query()->pluck('team_id')->unique()->all())->toBe([$data['teams'][1]->id]);
});

test('a stale device cannot silently replace newer drafts', function () {
    $data = judgingEvent();
    $team = $data['teams'][0];
    [$first, $second] = array_column($data['criteria'], 'id');
    sync($data['judge'], [sheet($data, $team, [7, 7])]);

    sync($data['judge'], [sheet($data, $team, [3, 3], overrides: ['known' => [$first => [null], $second => [null]]])])
        ->assertJsonPath('results.0.status', 'conflict');
    expect(Score::query()->pluck('score')->all())->toBe([7, 7]);

    sync($data['judge'], [sheet($data, $team, [3, 3], overrides: ['known' => [$first => [null, 7], $second => [null, 7]]])])
        ->assertJsonPath('results.0.status', 'saved');
    expect(Score::query()->pluck('score')->all())->toBe([3, 3]);
});

test('scores queued by one judge are never saved for another', function () {
    $data = judgingEvent();

    $this->actingAs(judgeFor($data['award']))
        ->postJson('/scoring', ['judge_id' => $data['judge']->id, 'sheets' => [sheet($data, $data['teams'][0], [5, 5])]])
        ->assertConflict();

    expect(Score::query()->count())->toBe(0);
});

test('scores that are not whole positive numbers are rejected', function (mixed $value) {
    $data = judgingEvent();

    sync($data['judge'], [sheet($data, $data['teams'][0], [$value, 1])])->assertUnprocessable();
})->with([-1, 7.5]);

test('a score above the maximum is rejected', function () {
    $data = judgingEvent();

    sync($data['judge'], [sheet($data, $data['teams'][0], [1, 11])])->assertJsonPath('results.0.status', 'rejected');

    expect(Score::query()->count())->toBe(0);
});

test('unknown criteria and teams are rejected', function () {
    $data = judgingEvent();

    sync($data['judge'], [
        sheet($data, $data['teams'][0], [1, 1], overrides: ['scores' => [Criterion::factory()->create()->id => 5]]),
        sheet($data, Team::factory()->create(), [5, 5]),
    ])->assertJsonPath('results.0.status', 'rejected')->assertJsonPath('results.1.status', 'rejected');
});

test('scoring is refused when the award or event is closed to the judge', function (Closure $close) {
    $data = judgingEvent();
    $close($data);

    sync($data['judge'], [sheet($data, $data['teams'][0], [5, 5])])->assertJsonPath('results.0.status', 'rejected');

    expect(Score::query()->count())->toBe(0);
})->with([
    'award locked' => [fn (array $data) => $data['award']->update(['is_locked' => true])],
    'event not in judging' => [fn (array $data) => $data['event']->update(['status' => EventStatus::Deliberation])],
    'event inactive' => [fn (array $data) => $data['event']->update(['is_active' => false])],
    'judge not on award' => [fn (array $data) => $data['award']->judges()->detach()],
    'judge cannot score' => [fn (array $data) => $data['event']->users()->updateExistingPivot($data['judge']->id, ['can_score' => false])],
]);

test('admins cannot open the scoring page and judges cannot open admin pages', function () {
    $this->actingAs(User::factory()->superAdmin()->create())->get('/scoring')->assertForbidden();

    $this->actingAs(User::factory()->judge()->create());
    foreach (['/events', '/teams', '/awards', '/award-templates', '/users', '/deliberation', '/deliberation/overview'] as $url) {
        $this->get($url)->assertForbidden();
    }
});
