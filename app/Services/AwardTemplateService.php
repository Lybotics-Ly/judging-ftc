<?php

namespace App\Services;

use App\Models\Award;
use App\Models\AwardTemplate;
use App\Models\CriterionTemplate;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * @phpstan-type CriterionRow array{id?: int|null, name: string, description?: string|null, weight: float|int|string, max_score: int|string}
 */
class AwardTemplateService
{
    /**
     * @param  array<string, mixed>  $attributes
     * @param  list<CriterionRow>  $criteria
     */
    public function create(array $attributes, array $criteria): AwardTemplate
    {
        return DB::transaction(function () use ($attributes, $criteria): AwardTemplate {
            $template = AwardTemplate::query()->create($attributes);
            $this->saveCriteria($template, $criteria);

            return $template;
        });
    }

    /**
     * Save the template and copy it to linked awards. Finalized awards are never touched. Scores are only reset
     * when criteria are added, removed, reweighted or rescaled, and only after an explicit confirmation.
     *
     * @param  array<string, mixed>  $attributes
     * @param  list<CriterionRow>  $criteria
     * @return array{synced: int, reset: bool}
     */
    public function update(AwardTemplate $template, array $attributes, array $criteria, User $user, bool $confirmed): array
    {
        return DB::transaction(function () use ($template, $attributes, $criteria, $user, $confirmed): array {
            $changesScoring = $this->changesScoring($template, $criteria);
            $awards = $template->awards()->where('is_finalized', false)->whereHas('event')->with('event')->lockForUpdate()->get();

            if ($changesScoring) {
                $this->authorizeReset($awards, $user, $confirmed);
            }

            $template->update($attributes);
            $this->saveCriteria($template, $criteria);
            $template->load('criteriaTemplates');

            $awards->each(fn (Award $award) => $this->syncAward($template, $award, $changesScoring));

            return ['synced' => $awards->count(), 'reset' => $changesScoring && $awards->isNotEmpty()];
        });
    }

    /** @param list<CriterionRow> $criteria */
    private function changesScoring(AwardTemplate $template, array $criteria): bool
    {
        $existing = $template->criteriaTemplates()->get()->keyBy('id');

        return count($criteria) !== $existing->count()
            || Arr::first($criteria, function (array $row) use ($existing): bool {
                $criterion = $existing->get($row['id'] ?? 0);

                return $criterion === null
                    || abs((float) $criterion->weight - (float) $row['weight']) > 0.001
                    || $criterion->max_score !== (int) $row['max_score'];
            }) !== null;
    }

    /** @param Collection<int, Award> $awards */
    private function authorizeReset(Collection $awards, User $user, bool $confirmed): void
    {
        if ($awards->contains(fn (Award $award): bool => $user->cannot('update', $award))) {
            throw ValidationException::withMessages([
                'criteria' => __('This template is used by an event you do not have access to, so its scoring criteria cannot be changed.'),
            ]);
        }

        if (! $confirmed && $awards->isNotEmpty()) {
            throw ValidationException::withMessages([
                'confirm_reset' => trans_choice('This template is used by :count open award. Changing its scoring criteria deletes every score on it. This cannot be undone.|This template is used by :count open awards. Changing its scoring criteria deletes every score on those awards. This cannot be undone.', $awards->count()),
            ]);
        }
    }

    /** @param list<CriterionRow> $criteria */
    private function saveCriteria(AwardTemplate $template, array $criteria): void
    {
        $template->criteriaTemplates()->whereNotIn('id', array_filter(array_column($criteria, 'id')))->delete();

        foreach ($criteria as $position => $row) {
            $template->criteriaTemplates()->updateOrCreate(['id' => $row['id'] ?? null], [
                'name' => $row['name'],
                'description' => $row['description'] ?? null,
                'weight' => $row['weight'],
                'max_score' => $row['max_score'],
                'display_order' => $position + 1,
            ]);
        }
    }

    private function syncAward(AwardTemplate $template, Award $award, bool $resetScores): void
    {
        $award->update($template->only(['name', 'code', 'description', 'is_ranked', 'is_hierarchical']));

        if ($resetScores) {
            $award->scores()->delete();
            $award->scoreRevisions()->delete();
            $award->criteria()->delete();
            $template->criteriaTemplates->each(fn (CriterionTemplate $criterion) => $criterion->cloneForAward($award));

            return;
        }

        $template->criteriaTemplates->each(
            fn (CriterionTemplate $criterion) => $award->criteria()
                ->where('criterion_template_id', $criterion->id)
                ->update($criterion->only(['name', 'description', 'display_order'])),
        );
    }
}
