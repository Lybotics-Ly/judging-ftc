<?php

namespace App\Services;

use App\Enums\EventStatus;
use App\Exceptions\ScoreConflictException;
use App\Http\Requests\SyncScoresRequest;
use App\Models\Award;
use App\Models\Criterion;
use App\Models\Event;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * @phpstan-import-type SubmittedSheet from SyncScoresRequest
 */
class ScoreSheetService
{
    /** @return Collection<int, Event> */
    public function eventsFor(User $judge): Collection
    {
        return Event::query()
            ->where('status', EventStatus::Judging)
            ->where('is_active', true)
            ->whereHas('users', fn (Builder $users) => $users->whereKey($judge->id)->where('event_user.can_score', true))
            ->with([
                'activeTeams',
                'awards' => fn (Relation $awards) => $awards
                    ->where('is_locked', false)
                    ->whereHas('judges', fn (Builder $judges) => $judges->whereKey($judge->id))
                    ->orderBy('name')
                    ->with('activeCriteria'),
            ])
            ->orderBy('name')
            ->get();
    }

    /**
     * @param  Collection<int, Event>  $events
     * @return array<int, array<string, mixed>>
     */
    public function describe(Collection $events): array
    {
        return $events->map(fn (Event $event): array => [
            'id' => $event->id,
            'name' => $event->name,
            'teams' => $event->activeTeams->sortBy('team_number')->values()
                ->map(fn (Team $team): array => $team->only(['id', 'team_number', 'team_name', 'is_rookie'])),
            'awards' => $event->awards->map(fn (Award $award): array => [
                'id' => $award->id,
                'name' => $award->name,
                'description' => $award->description,
                'criteria' => $award->activeCriteria->map(fn (Criterion $criterion): array => [
                    'id' => $criterion->id,
                    'name' => $criterion->name,
                    'description' => $criterion->description,
                    'weight' => (float) $criterion->weight,
                    'max_score' => $criterion->max_score,
                ]),
            ]),
        ])->all();
    }

    /**
     * @param  Collection<int, Event>  $events
     * @return array<int, array{team_id: int, criterion_id: int, score: int, is_submitted: bool}>
     */
    public function scoresFor(User $judge, Collection $events): array
    {
        return Score::query()
            ->where('judge_id', $judge->id)
            ->whereIn('award_id', $events->flatMap(fn (Event $event) => $event->awards->modelKeys()))
            ->get()
            ->map(fn (Score $score): array => [
                'team_id' => $score->team_id,
                'criterion_id' => $score->criterion_id,
                'score' => $score->score,
                'is_submitted' => $score->isSubmitted(),
            ])->all();
    }

    /**
     * Store one sheet on its own, so a sheet that is refused never blocks the others.
     *
     * @param  SubmittedSheet  $sheet
     * @return array{award_id: int, team_id: int, status: 'saved'|'rejected'|'conflict', message: string|null}
     */
    public function sync(User $judge, array $sheet): array
    {
        $result = ['award_id' => $sheet['award_id'], 'team_id' => $sheet['team_id']];

        try {
            DB::transaction(function () use ($judge, $sheet): void {
                $award = Award::query()->lockForUpdate()->findOrFail($sheet['award_id']);
                $team = $award->event()->firstOrFail()->activeTeams()->findOrFail($sheet['team_id']);

                if ($this->isAlreadySubmitted($judge, $award, $team, $sheet['scores'])) {
                    return;
                }

                Gate::forUser($judge)->authorize('score', $award);
                $this->save($judge, $award, $team, $sheet);
            });
        } catch (ScoreConflictException $conflict) {
            return [...$result, 'status' => 'conflict', 'message' => $conflict->getMessage()];
        } catch (ValidationException $invalid) {
            return [...$result, 'status' => 'rejected', 'message' => $invalid->getMessage()];
        } catch (AuthorizationException) {
            return [...$result, 'status' => 'rejected', 'message' => __('This award is closed for scoring, or you are no longer assigned to it.')];
        } catch (ModelNotFoundException) {
            return [...$result, 'status' => 'rejected', 'message' => __('This award or team is no longer part of the event.')];
        }

        return [...$result, 'status' => 'saved', 'message' => null];
    }

    /**
     * A device repeats a sheet when it lost the connection before the answer arrived.
     *
     * @param  array<int, int|null>  $scores
     */
    private function isAlreadySubmitted(User $judge, Award $award, Team $team, array $scores): bool
    {
        $submitted = Score::query()
            ->where(['award_id' => $award->id, 'team_id' => $team->id, 'judge_id' => $judge->id])
            ->whereNotNull('submitted_at')
            ->pluck('score', 'criterion_id')
            ->all();

        ksort($submitted);
        ksort($scores);

        return $submitted !== [] && $submitted === $scores;
    }

    /**
     * Save one judge's scores for a team. Submitted scores are permanent and are never overwritten.
     *
     * @param  SubmittedSheet  $sheet
     */
    private function save(User $judge, Award $award, Team $team, array $sheet): void
    {
        ['scores' => $scores, 'submit' => $submit, 'known' => $known] = $sheet;
        $criteria = $award->activeCriteria()->get()->keyBy('id');
        $existing = Score::query()
            ->where(['award_id' => $award->id, 'team_id' => $team->id, 'judge_id' => $judge->id])
            ->get()
            ->keyBy('criterion_id');

        if (array_diff(array_keys($scores), $criteria->keys()->all()) !== []) {
            $this->fail(__('The criteria for this award have changed. Reload the page and try again.'));
        }

        $open = $criteria->reject(fn (Criterion $criterion): bool => $existing->get($criterion->id)?->isSubmitted() ?? false);

        if ($open->isEmpty()) {
            $this->fail(__('Scores for team #:number on :award are already submitted.', ['number' => $team->team_number, 'award' => __($award->name)]));
        }

        foreach ($open as $criterion) {
            $stored = $existing->get($criterion->id)?->score;
            $value = array_key_exists($criterion->id, $scores)
                ? $scores[$criterion->id]
                : $stored;

            if ($stored !== $value && array_key_exists($criterion->id, $known) && ! in_array($stored, $known[$criterion->id], true)) {
                throw new ScoreConflictException(__('These scores were changed on another device after you opened them here.'));
            }

            if ($value === null) {
                if ($submit) {
                    $this->fail(__('Score every criterion for team #:number on :award before submitting.', ['number' => $team->team_number, 'award' => __($award->name)]));
                }

                $existing->get($criterion->id)?->delete();

                continue;
            }

            if ($value < 0 || $value > $criterion->max_score) {
                $this->fail(__(':criterion must be between 0 and :max.', ['criterion' => __($criterion->name), 'max' => $criterion->max_score]));
            }

            Score::query()->updateOrCreate([
                'award_id' => $award->id,
                'criterion_id' => $criterion->id,
                'team_id' => $team->id,
                'judge_id' => $judge->id,
            ], [
                'score' => $value,
                'submitted_at' => $submit ? now() : null,
            ]);
        }
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['scores' => $message]);
    }
}
