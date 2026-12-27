<?php

namespace App\Services;

use App\Enums\FtcAwardType;
use App\Enums\InspireCategory;
use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * @phpstan-import-type Ranking from AhpCalculationService
 * @phpstan-import-type Evaluation from AhpCalculationService
 *
 * @phpstan-type CategoryResult array{category: string, award: string, rank: int, score: float}
 */
class AwardRankingService
{
    public function __construct(private readonly AhpCalculationService $ahp) {}

    /** @return Evaluation */
    public function evaluate(Award $award): array
    {
        return $award->isChosenFromOtherAwards() ? $this->inspire($award) : $this->ahp->evaluate($award);
    }

    /**
     * Order teams by their best rank in each Inspire category. Teams missing a category come after teams that have all of them.
     *
     * @return Evaluation
     */
    private function inspire(Award $award): array
    {
        $sources = [];

        foreach ($award->event?->awards()->orderBy('name')->get() ?? new Collection as $source) {
            $category = FtcAwardType::guess($source->code, $source->name)?->inspireCategory();

            if ($category !== null) {
                $sources[] = ['award' => $source, 'category' => $category, 'evaluation' => $this->ahp->evaluate($source)];
            }
        }

        $submitted = array_sum(array_column(array_column(array_column($sources, 'evaluation'), 'stats'), 'submitted'));
        $possible = array_sum(array_column(array_column(array_column($sources, 'evaluation'), 'stats'), 'possible'));

        return [
            'weights_total' => 100.0,
            'weights_valid' => true,
            'stats' => [
                'teams' => $award->event?->activeTeams()->count() ?? 0,
                'judges' => User::query()->whereHas('awards', fn ($awards) => $awards->whereKey(array_map(fn (array $source): int => $source['award']->id, $sources)))->count(),
                'submitted' => $submitted,
                'possible' => $possible,
                'completion' => $possible > 0 ? round($submitted / $possible * 100, 1) : 0.0,
            ],
            'rankings' => $this->contenders($sources, $this->otherWins($award)),
        ];
    }

    /**
     * @param  list<array{award: Award, category: InspireCategory, evaluation: Evaluation}>  $sources
     * @param  array<int, array{award: string, level: int}>  $otherWins
     * @return list<Ranking>
     */
    private function contenders(array $sources, array $otherWins): array
    {
        $teams = [];
        $best = [];

        foreach ($sources as ['award' => $source, 'category' => $category, 'evaluation' => $evaluation]) {
            foreach ($evaluation['rankings'] as $ranking) {
                $teamId = $ranking['team_id'];
                $current = $best[$teamId][$category->value] ?? null;
                $teams[$teamId] ??= $ranking;

                if ($current === null || [$ranking['rank'], -$ranking['weighted_score']] < [$current['rank'], -$current['score']]) {
                    $best[$teamId][$category->value] = [
                        'category' => $category->value,
                        'award' => $source->name,
                        'rank' => $ranking['rank'],
                        'score' => $ranking['weighted_score'],
                    ];
                }
            }
        }

        $total = count(InspireCategory::cases());
        $results = [];

        foreach ($teams as $teamId => $team) {
            $categories = array_values($best[$teamId]);
            $results[] = [
                'order' => [-count($categories), array_sum(array_column($categories, 'rank'))],
                'ranking' => [
                    'team_id' => $teamId,
                    'team_number' => $team['team_number'],
                    'team_name' => $team['team_name'],
                    'is_rookie' => $team['is_rookie'],
                    'weighted_score' => array_sum(array_column($categories, 'score')) / $total,
                    'completion' => round(count($categories) / $total * 100, 1),
                    'variance' => 'low',
                    'criteria' => [],
                    'judges' => [],
                    'categories' => $categories,
                    'other_win' => $otherWins[$teamId] ?? null,
                ],
            ];
        }

        usort($results, fn (array $first, array $second): int => [$first['order'], -$first['ranking']['weighted_score']] <=> [$second['order'], -$second['ranking']['weighted_score']]);

        $orders = array_column($results, 'order');

        return array_map(fn (array $result): array => [
            ...$result['ranking'],
            'rank' => (int) array_search($result['order'], $orders, true) + 1,
            'is_tied' => count(array_keys($orders, $result['order'], true)) > 1,
        ], $results);
    }

    /** @return array<int, array{award: string, level: int}> */
    private function otherWins(Award $award): array
    {
        $wins = [];

        $assignments = AwardAssignment::query()
            ->whereIn('award_id', Award::query()->where('event_id', $award->event_id)->whereKeyNot($award->id)->select('id'))
            ->with('award')
            ->orderByDesc('level')
            ->get();

        foreach ($assignments as $assignment) {
            if ($assignment->award !== null) {
                $wins[$assignment->team_id] = ['award' => $assignment->award->name, 'level' => (int) $assignment->level];
            }
        }

        return $wins;
    }
}
