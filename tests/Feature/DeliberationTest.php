<?php

use App\Enums\FtcAwardType;
use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\Team;
use App\Services\AhpCalculationService;
use Inertia\Testing\AssertableInertia as Assert;

test('teams are ranked by weighted judge averages', function () {
    $data = judgingEvent();
    [$first, $second] = $data['teams'];
    submitScores($data['judge'], $first, $data['criteria'], [10, 5]);
    submitScores(judgeFor($data['award']), $first, $data['criteria'], [8, 5]);
    submitScores($data['judge'], $second, $data['criteria'], [5, 10]);

    $result = app(AhpCalculationService::class)->evaluate($data['award']);

    expect($result['rankings'])->toHaveCount(2)
        ->and($result['rankings'][0]['team_id'])->toBe($first->id)
        ->and($result['rankings'][0]['weighted_score'])->toEqualWithDelta(0.74, 0.0001)
        ->and($result['rankings'][1]['weighted_score'])->toEqualWithDelta(0.7, 0.0001)
        ->and($result['stats'])->toMatchArray(['possible' => 8, 'submitted' => 6, 'completion' => 75.0]);
});

test('a score of zero counts as scored', function () {
    $data = judgingEvent(teams: 1);
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [0, 0]);

    $ranking = app(AhpCalculationService::class)->evaluate($data['award'])['rankings'][0];

    expect($ranking['completion'])->toBe(100.0)->and($ranking['weighted_score'])->toBe(0.0);
});

test('tied teams share a rank and the next rank is skipped', function () {
    $data = judgingEvent(teams: 3);
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [8, 8]);
    submitScores($data['judge'], $data['teams'][1], $data['criteria'], [8, 8]);
    submitScores($data['judge'], $data['teams'][2], $data['criteria'], [2, 2]);

    $rankings = app(AhpCalculationService::class)->evaluate($data['award'])['rankings'];

    expect(array_column($rankings, 'rank'))->toBe([1, 1, 3])
        ->and(array_column($rankings, 'is_tied'))->toBe([true, true, false]);
});

test('judges who disagree strongly are flagged', function () {
    $data = judgingEvent(teams: 1);
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [10, 5]);
    submitScores(judgeFor($data['award']), $data['teams'][0], $data['criteria'], [1, 5]);

    $ranking = app(AhpCalculationService::class)->evaluate($data['award'])['rankings'][0];

    expect($ranking['variance'])->toBe('high')
        ->and(array_column($ranking['criteria'], 'high_variance'))->toBe([true, false]);
});

test('invalid weights are reported instead of breaking the page', function () {
    $data = judgingEvent(weights: [60, 30]);
    submitScores($data['judge'], $data['teams'][0], $data['criteria'], [10, 5]);

    $this->actingAs(adminFor($data['event']))->get("/deliberation?event={$data['event']->id}&award={$data['award']->id}")
        ->assertInertia(fn (Assert $page) => $page->where('award.weights_valid', false)->where('award.weights_total', 90)->has('award.rankings', 0));
});

test('places follow the FTC Live limits', function (string $code, int $teams, int $places) {
    expect(Award::factory()->make(['code' => $code])->availableLevels($teams))->toHaveCount($places);
})->with([['control', 20, 1], ['control', 21, 2], ['control', 41, 3], ['inspire', 10, 1], ['inspire', 11, 2], ['motivation', 20, 1]]);

test('a winner beyond the limit stays visible so it can be removed', function () {
    $data = judgingEvent();
    AwardAssignment::factory()->create(['award_id' => $data['award']->id, 'team_id' => $data['teams'][0]->id, 'level' => '3']);
    $this->actingAs(adminFor($data['event']));

    $this->get("/deliberation?event={$data['event']->id}&award={$data['award']->id}")
        ->assertInertia(fn (Assert $page) => $page->has('award.levels', 2)->where('award.levels.1', ['level' => 3, 'label' => '3rd', 'is_available' => false]));
});

test("judges' comments stay with the team and only winners can have one", function () {
    $data = judgingEvent(teams: 21);
    [$first, $second] = $data['teams'];
    $url = "/deliberation/awards/{$data['award']->id}/winners";
    $this->actingAs(adminFor($data['event']));
    $this->post($url, ['team_id' => $first->id, 'level' => 1]);

    $this->put("{$url}/{$first->id}/comment", ['comment' => 'Great robot'])->assertSessionHasNoErrors();
    $this->put("{$url}/{$second->id}/comment", ['comment' => 'Not a winner'])->assertSessionHasErrors('comment');
    $this->post($url, ['team_id' => $first->id, 'level' => 2]);

    expect($data['award']->awardAssignments()->sole())->level->toBe('2')->comment->toBe('Great robot');

    $this->actingAs(adminFor($data['event'], canDeliberate: false))->put("{$url}/{$first->id}/comment", ['comment' => 'x'])->assertForbidden();
});

test('a team can be assigned, moved and removed', function () {
    $data = judgingEvent(teams: 21);
    [$first, $second] = $data['teams'];
    submitScores($data['judge'], $first, $data['criteria'], [10, 10]);
    submitScores($data['judge'], $second, $data['criteria'], [5, 5]);
    $url = "/deliberation/awards/{$data['award']->id}/winners";
    $this->actingAs(adminFor($data['event']));

    $this->post($url, ['team_id' => $first->id, 'level' => 1])->assertSessionHasNoErrors();
    expect($data['award']->awardAssignments()->sole())->rank->toBe(1)->is_override->toBeFalse();

    $this->post($url, ['team_id' => $first->id, 'level' => 2])->assertSessionHasNoErrors();
    $this->post($url, ['team_id' => $second->id, 'level' => 1])->assertSessionHasNoErrors();
    expect($data['award']->awardAssignments()->orderBy('level')->pluck('team_id')->all())->toBe([$second->id, $first->id])
        ->and($data['award']->awardAssignments()->where('level', '1')->sole()->is_override)->toBeTrue();

    $this->post($url, ['team_id' => $first->id, 'level' => 3])->assertSessionHasErrors('level');
    $this->post($url, ['team_id' => Team::factory()->create()->id, 'level' => 1])->assertSessionHasErrors('team_id');

    $this->delete("{$url}/1")->assertSessionHasNoErrors();
    expect($data['award']->awardAssignments()->count())->toBe(1);
});

test('the award must be locked before it is finalized, and stays final', function () {
    $data = judgingEvent();
    $base = "/deliberation/awards/{$data['award']->id}";
    $this->actingAs(adminFor($data['event']));

    $this->post("{$base}/finalize")->assertSessionHasErrors('award');
    $this->post("{$base}/lock")->assertSessionHasNoErrors();
    $this->post("{$base}/winners", ['team_id' => $data['teams'][0]->id, 'level' => 1])->assertSessionHasErrors('award');
    $this->post("{$base}/finalize")->assertSessionHasNoErrors();
    $this->post("{$base}/unlock")->assertSessionHasErrors('award');

    expect($data['award']->refresh())->is_locked->toBeTrue()->is_finalized->toBeTrue();
});

test('an admin without deliberation access is refused everywhere', function () {
    $data = judgingEvent();
    $base = "/deliberation/awards/{$data['award']->id}";
    $this->actingAs(adminFor($data['event'], canDeliberate: false));

    foreach (['lock', 'unlock', 'finalize', 'winners'] as $action) {
        $this->post("{$base}/{$action}")->assertForbidden();
    }

    $this->get("{$base}/export")->assertForbidden();
    $this->get("/deliberation/events/{$data['event']->id}/export")->assertForbidden();
    $this->get("/deliberation/events/{$data['event']->id}/export-ftc-live")->assertForbidden();
    $this->get('/deliberation')->assertInertia(fn (Assert $page) => $page->has('events', 0));
});

test('exports label winners and neutralize formulas', function () {
    $data = judgingEvent();
    $team = $data['teams'][0];
    $team->update(['team_name' => '=1+1']);
    submitScores($data['judge'], $team, $data['criteria'], [10, 10]);
    $admin = adminFor($data['event']);
    $this->actingAs($admin)->post("/deliberation/awards/{$data['award']->id}/winners", ['team_id' => $team->id, 'level' => 1]);

    $rankings = $this->get("/deliberation/awards/{$data['award']->id}/export")->streamedContent();
    $overview = $this->get("/deliberation/events/{$data['event']->id}/export")->streamedContent();

    expect($rankings)->toContain("'=1+1")->toContain(',1st,')
        ->and($overview)->toContain("#{$team->team_number} - =1+1");
});

test('the overview summarises every award', function () {
    $data = judgingEvent();

    $this->actingAs(adminFor($data['event']))->get('/deliberation/overview')
        ->assertInertia(fn (Assert $page) => $page->has('awards', 1)->where('awards.0.status', 'Open'));
});

test('winners are exported in the FTC Live format, without places it would reject', function () {
    $data = judgingEvent(teams: 11);
    $event = $data['event'];
    $event->update(['code' => 'CLTEST']);
    [$first, $second] = $data['teams'];
    $award = fn (string $name, string $code) => Award::factory()->for($event)->create(['name' => $name, 'code' => $code]);
    $inspire = $award('Inspire Award', 'INS-1');
    $innovation = $award('Innovation Award', 'innovation');
    $award('Think Award', 'think');
    $motivation = $award('Motivation Award', 'motivation');

    foreach ([[$inspire, $second, '2'], [$inspire, $first, '1'], [$innovation, $first, '1'], [$innovation, $second, '2'], [$motivation, $first, '1']] as [$winning, $team, $level]) {
        AwardAssignment::factory()->create(['award_id' => $winning->id, 'team_id' => $team->id, 'level' => $level]);
    }

    $innovation->awardAssignments()->where('level', '1')->update(['comment' => 'روبوت رائع']);
    $this->actingAs(adminFor($event));
    $response = $this->get("/deliberation/events/{$event->id}/export-ftc-live")->assertOk()->assertDownload('awards_cltest.json');

    expect(json_decode($response->streamedContent(), true))->toBe([
        ['type' => 11, 'subType' => 0, 'place' => 1, 'team' => $first->team_number],
        ['type' => 11, 'subType' => 0, 'place' => 2, 'team' => $second->team_number],
        ['type' => 7, 'subType' => 0, 'place' => 1, 'team' => $first->team_number, 'comment' => 'روبوت رائع'],
    ]);
});

test('award names and codes are matched to FTC Live numbers', function (string $code, string $name, ?FtcAwardType $type) {
    expect(FtcAwardType::guess($code, $name))->toBe($type);
})->with([
    ['design', 'Best robot', FtcAwardType::Design],
    ['A-1', "Judges' Choice Award", FtcAwardType::JudgesChoice],
    ['A-2', 'Innovate Award sponsored by RTX', FtcAwardType::Innovate],
    ['reach-award', 'x', FtcAwardType::Reach],
    ['A-3', 'Community Award', null],
]);

test('places match the FTC Live limits for the event size', function (int $teams, int $inspire, int $others) {
    expect(FtcAwardType::Inspire->places($teams))->toBe($inspire)
        ->and(FtcAwardType::Control->places($teams))->toBe($others);
})->with([[10, 1, 1], [11, 2, 1], [20, 2, 1], [21, 3, 2], [40, 3, 2], [41, 3, 3]]);
