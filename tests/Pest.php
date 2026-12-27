<?php

use App\Enums\EventStatus;
use App\Models\Award;
use App\Models\Criterion;
use App\Models\Event;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/**
 * An event in the judging phase with one award, its criteria and one assigned judge.
 *
 * @param  array<int, float|int>  $weights
 * @return array{event: Event, award: Award, criteria: list<Criterion>, teams: list<Team>, judge: User}
 */
function judgingEvent(int $teams = 2, array $weights = [60, 40]): array
{
    $event = Event::factory()->create(['status' => EventStatus::Judging]);
    $award = Award::factory()->for($event)->create();
    $judge = judgeFor($award);

    return [
        'event' => $event,
        'award' => $award,
        'criteria' => array_map(
            fn (int $index, float|int $weight): Criterion => Criterion::factory()->for($award)->create(['weight' => $weight, 'display_order' => $index]),
            array_keys($weights),
            $weights,
        ),
        'teams' => $teams === 0 ? [] : Team::factory($teams)->forEvent($event)->create()->all(),
        'judge' => $judge,
    ];
}

function judgeFor(Award $award): User
{
    $judge = User::factory()->judge()->create();
    $award->event->users()->attach($judge, ['can_score' => true]);
    $award->judges()->attach($judge);

    return $judge;
}

function adminFor(Event $event, bool $canDeliberate = true): User
{
    $admin = User::factory()->admin()->create();
    $event->users()->attach($admin, ['can_deliberate' => $canDeliberate]);

    return $admin;
}

/** @param list<Criterion> $criteria @param list<int> $values */
function submitScores(User $judge, Team $team, array $criteria, array $values): void
{
    foreach ($criteria as $index => $criterion) {
        Score::factory()->create([
            'award_id' => $criterion->award_id,
            'criterion_id' => $criterion->id,
            'team_id' => $team->id,
            'judge_id' => $judge->id,
            'score' => $values[$index],
        ]);
    }
}
