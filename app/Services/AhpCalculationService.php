<?php

namespace App\Services;

use App\Models\Award;
use App\Models\Criterion;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;

/**
 * @phpstan-type CriterionResult array{id: int, name: string, weight: float, max_score: int, average: float|null, contribution: float, high_variance: bool}
 * @phpstan-type JudgeResult array{id: int, name: string, scores: array<int, int>}
 * @phpstan-type Ranking array{team_id: int, team_number: int, team_name: string, is_rookie: bool, rank: int, is_tied: bool, weighted_score: float, completion: float, variance: string, criteria: list<CriterionResult>, judges: list<JudgeResult>, categories?: list<array{category: string, award: string, rank: int, score: float}>, other_win?: array{award: string, level: int}|null}
 * @phpstan-type Stats array{teams: int, judges: int, submitted: int, possible: int, completion: float}
 * @phpstan-type Evaluation array{weights_total: float, weights_valid: bool, stats: Stats, rankings: list<Ranking>}
 */
class AhpCalculationService
{
    private const float TIE_TOLERANCE = 0.0001;

    private const float HIGH_VARIANCE_SHARE = 0.2;

    /**
     * Rank an event's active teams on an award. Each judge average is normalised to the criterion maximum and
     * multiplied by the criterion weight, so the final score is between 0 and 1.
     *
     * @return Evaluation
     */
    public function evaluate(Award $award): array
    {
        $criteria = $award->activeCriteria()->get();
        $teams = $award->event?->activeTeams()->orderBy('team_number')->get() ?? new EloquentCollection;
        $judges = $award->judges()->get();
        $scores = $award->scores()
            ->whereNotNull('submitted_at')
            ->whereIn('criterion_id', $criteria->modelKeys())
            ->whereIn('team_id', $teams->modelKeys())
            ->with('judge')
            ->get();

        $weightsTotal = round((float) $criteria->sum(fn (Criterion $criterion): float => (float) $criterion->weight), 2);
        $weightsValid = abs($weightsTotal - 100) <= 0.01;

        return [
            'weights_total' => $weightsTotal,
            'weights_valid' => $weightsValid,
            'stats' => $this->stats($teams, $criteria, $judges, $scores),
            'rankings' => $weightsValid ? $this->rank($teams, $criteria, $judges, $scores) : [],
        ];
    }

    /**
     * @param  EloquentCollection<int, Team>  $teams
     * @param  EloquentCollection<int, Criterion>  $criteria
     * @param  EloquentCollection<int, User>  $judges
     * @param  EloquentCollection<int, Score>  $scores
     * @return Stats
     */
    private function stats(EloquentCollection $teams, EloquentCollection $criteria, EloquentCollection $judges, EloquentCollection $scores): array
    {
        $possible = $teams->count() * $criteria->count() * $judges->count();
        $submitted = $scores->whereIn('judge_id', $judges->modelKeys())->count();

        return [
            'teams' => $teams->count(),
            'judges' => $judges->count(),
            'submitted' => $submitted,
            'possible' => $possible,
            'completion' => $possible > 0 ? round($submitted / $possible * 100, 1) : 0.0,
        ];
    }

    /**
     * @param  EloquentCollection<int, Team>  $teams
     * @param  EloquentCollection<int, Criterion>  $criteria
     * @param  EloquentCollection<int, User>  $judges
     * @param  EloquentCollection<int, Score>  $scores
     * @return list<Ranking>
     */
    private function rank(EloquentCollection $teams, EloquentCollection $criteria, EloquentCollection $judges, EloquentCollection $scores): array
    {
        $byTeam = $scores->groupBy('team_id');

        $results = $teams
            ->filter(fn (Team $team): bool => $byTeam->has($team->id))
            ->map(fn (Team $team): array => $this->teamResult($team, $criteria, $judges, $byTeam->get($team->id) ?? new EloquentCollection))
            ->sortByDesc('weighted_score')
            ->values()
            ->all();

        $rankings = [];
        $rank = 1;

        foreach ($results as $index => $result) {
            $tiedWithPrevious = $index > 0 && $this->isTie($results[$index - 1]['weighted_score'], $result['weighted_score']);
            $tiedWithNext = isset($results[$index + 1]) && $this->isTie($result['weighted_score'], $results[$index + 1]['weighted_score']);
            $rank = $tiedWithPrevious ? $rank : $index + 1;

            $rankings[] = [...$result, 'rank' => $rank, 'is_tied' => $tiedWithPrevious || $tiedWithNext];
        }

        return $rankings;
    }

    /**
     * @param  EloquentCollection<int, Criterion>  $criteria
     * @param  EloquentCollection<int, User>  $judges
     * @param  Collection<int, Score>  $scores
     * @return array{team_id: int, team_number: int, team_name: string, is_rookie: bool, weighted_score: float, completion: float, variance: string, criteria: list<CriterionResult>, judges: list<JudgeResult>}
     */
    private function teamResult(Team $team, EloquentCollection $criteria, EloquentCollection $judges, Collection $scores): array
    {
        $byCriterion = $scores->groupBy('criterion_id');

        $results = array_values($criteria->map(function (Criterion $criterion) use ($byCriterion): array {
            $values = array_values(($byCriterion->get($criterion->id) ?? collect())->map(fn (Score $score): int => $score->score)->all());
            $average = $values === [] ? null : array_sum($values) / count($values);

            return [
                'id' => $criterion->id,
                'name' => $criterion->name,
                'weight' => (float) $criterion->weight,
                'max_score' => $criterion->max_score,
                'average' => $average,
                'contribution' => $average === null ? 0.0 : $average / $criterion->max_score * (float) $criterion->weight / 100,
                'high_variance' => $this->standardDeviation($values) > $criterion->max_score * self::HIGH_VARIANCE_SHARE,
            ];
        })->all());

        $scored = count(array_filter($results, fn (array $result): bool => $result['average'] !== null));
        $contested = count(array_filter($results, fn (array $result): bool => $result['high_variance']));

        return [
            'team_id' => $team->id,
            'team_number' => $team->team_number,
            'team_name' => $team->team_name,
            'is_rookie' => $team->is_rookie,
            'weighted_score' => array_sum(array_column($results, 'contribution')),
            'completion' => round($scored / count($results) * 100, 1),
            'variance' => $this->varianceLevel($contested / count($results)),
            'criteria' => $results,
            'judges' => $this->judgeResults($judges, $scores),
        ];
    }

    /**
     * @param  EloquentCollection<int, User>  $judges
     * @param  Collection<int, Score>  $scores
     * @return list<JudgeResult>
     */
    private function judgeResults(EloquentCollection $judges, Collection $scores): array
    {
        $byJudge = $scores->groupBy('judge_id');
        $scoringJudges = $scores->map(fn (Score $score): ?User => $score->judge)->filter();

        return array_values($judges->toBase()->merge($scoringJudges)
            ->unique('id')
            ->sortBy('name')
            ->map(fn (User $judge): array => [
                'id' => $judge->id,
                'name' => $judge->name,
                'scores' => ($byJudge->get($judge->id) ?? collect())
                    ->mapWithKeys(fn (Score $score): array => [$score->criterion_id => $score->score])
                    ->all(),
            ])
            ->all());
    }

    /** @param list<int> $values */
    private function standardDeviation(array $values): float
    {
        if (count($values) < 2) {
            return 0.0;
        }

        $mean = array_sum($values) / count($values);

        return sqrt(array_sum(array_map(fn (int $value): float => ($value - $mean) ** 2, $values)) / count($values));
    }

    private function varianceLevel(float $contestedShare): string
    {
        return match (true) {
            $contestedShare >= 0.5 => 'high',
            $contestedShare >= 0.25 => 'medium',
            default => 'low',
        };
    }

    private function isTie(float $first, float $second): bool
    {
        return abs($first - $second) <= self::TIE_TOLERANCE;
    }
}
