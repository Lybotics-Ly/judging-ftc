<?php

use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\AwardTemplate;
use App\Models\Criterion;
use App\Models\Team;
use App\Models\User;
use App\Services\AwardRankingService;
use Database\Seeders\FtcAwardTemplatesSeeder;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

/** @return array<string, mixed> */
function inspireEvent(): array
{
    $data = judgingEvent(teams: 0);
    $data['award']->delete();
    $teams = Team::factory(3)->forEvent($data['event'])->create()->all();
    $scores = ['design' => [9, 8, 10], 'control' => [2, 1, 3], 'reach' => [9, 8, null], 'think' => [8, 9, 10]];

    foreach ($scores as $code => $values) {
        $award = Award::factory()->for($data['event'])->create(['code' => $code, 'name' => ucfirst($code).' Award']);
        $award->judges()->attach($data['judge']);
        $criterion = Criterion::factory()->for($award)->create(['weight' => 100]);

        foreach (array_filter($values, is_int(...)) as $index => $value) {
            submitScores($data['judge'], $teams[$index], [$criterion], [$value]);
        }
    }

    return [...$data, 'teams' => $teams, 'award' => Award::factory()->for($data['event'])->create(['code' => 'inspire', 'name' => 'Inspire Award'])];
}

test('inspire lists teams by their best ranks, and teams missing a category come last', function () {
    $data = inspireEvent();
    [$first, $second, $third] = $data['teams'];

    $rankings = app(AwardRankingService::class)->evaluate($data['award'])['rankings'];

    expect(array_column($rankings, 'team_id'))->toBe([$first->id, $second->id, $third->id])
        ->and(array_column($rankings[0]['categories'], 'rank', 'category'))->toBe(['robot' => 2, 'team' => 1, 'think' => 3])
        ->and(array_column($rankings[2]['categories'], 'category'))->toBe(['robot', 'think']);
});

test('inspire shows teams that already won another award and can be given to a team', function () {
    $data = inspireEvent();
    $team = $data['teams'][0];
    AwardAssignment::factory()->create(['award_id' => Award::query()->where('code', 'think')->sole()->id, 'team_id' => $team->id, 'level' => '1']);
    $this->actingAs(adminFor($data['event']));

    $this->get("/deliberation?event={$data['event']->id}&award={$data['award']->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->where('award.is_chosen_from_other_awards', true)
            ->where('award.rankings.0.other_win.award', 'Think Award'));

    $this->post("/deliberation/awards/{$data['award']->id}/winners", ['team_id' => $team->id, 'level' => 1])->assertSessionHasNoErrors();

    expect(json_decode($this->get("/deliberation/events/{$data['event']->id}/export-ftc-live")->streamedContent(), true))
        ->toContain(['type' => 11, 'subType' => 0, 'place' => 1, 'team' => $team->team_number]);
});

test('judges never get an empty inspire sheet', function () {
    $data = inspireEvent();
    $data['award']->judges()->attach($data['judge']);

    $this->actingAs($data['judge'])->get('/scoring')
        ->assertInertia(fn (Assert $page) => $page->where('events.0.awards', fn ($awards) => collect($awards)->pluck('name')->doesntContain('Inspire Award')));

    $this->actingAs(User::factory()->superAdmin()->create())->get("/events/{$data['event']->id}/judge-assignments")
        ->assertInertia(fn (Assert $page) => $page->has('awards', 4));
});

test('the inspire template can be saved without criteria, other templates cannot', function () {
    $this->seed(FtcAwardTemplatesSeeder::class);
    $this->actingAs(User::factory()->superAdmin()->create());
    $payload = fn (AwardTemplate $template): array => [...$template->only(['name', 'code', 'description', 'judging_guidelines', 'is_ranked', 'is_hierarchical', 'is_active', 'display_order']), 'criteria' => []];
    $inspire = AwardTemplate::query()->where('code', 'inspire')->sole();
    $think = AwardTemplate::query()->where('code', 'think')->sole();

    $this->put("/award-templates/{$inspire->id}", $payload($inspire))->assertSessionHasNoErrors();
    $this->put("/award-templates/{$think->id}", $payload($think))->assertSessionHasErrors('criteria');
});

test('existing installations get the inspire template once', function () {
    $migration = require database_path('migrations/2026_12_27_000003_add_inspire_award_template.php');
    $migration->up();
    expect(DB::table('award_templates')->count())->toBe(0);

    AwardTemplate::factory()->create(['code' => 'think', 'name' => 'Think Award']);
    $migration->up();
    $migration->up();

    expect(AwardTemplate::query()->where('code', 'inspire')->count())->toBe(1);
});
