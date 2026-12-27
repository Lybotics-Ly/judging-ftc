<?php

namespace App\Services;

use App\Enums\EventStatus;
use App\Enums\ScoreAction;
use App\Exceptions\ScoreConflictException;
use App\Http\Requests\SyncScoresRequest;
use App\Models\Award;
use App\Models\Criterion;
use App\Models\Event;
use App\Models\Score;
use App\Models\ScoreRevision;
use App\Models\Team;
use App\Models\User;
use Carbon\CarbonImmutable;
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
                    ->whereHas('criteria', fn (Builder $criteria) => $criteria->where('is_active', true))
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
     * Sheets an admin sent back or changed since the judge last touched them.
     *
     * @param  Collection<int, Event>  $events
     * @return array<int, array{award_id: int, team_id: int, type: 'returned'|'changed', note: string|null}>
     */
    public function noticesFor(User $judge, Collection $events): array
    {
        $notices = [];

        $revisions = ScoreRevision::query()
            ->latestPerSheet()
            ->where('judge_id', $judge->id)
            ->where(fn (Builder $changed) => $changed->whereNull('changed_by')->orWhere('changed_by', '!=', $judge->id))
            ->whereIn('award_id', $events->flatMap(fn (Event $event) => $event->awards->modelKeys()))
            ->get();

        foreach ($revisions as $revision) {
            $notices[] = [
                'award_id' => $revision->award_id,
                'team_id' => $revision->team_id,
                'type' => $revision->action === ScoreAction::Returned ? 'returned' : 'changed',
                'note' => $revision->note,
            ];
        }

        return $notices;
    }

    /**
     * Change a judge's submitted scores as an admin.
     *
     * @param  array<int, int|null>  $scores
     * @param  array<int, list<int|null>>  $known
     *
     * @throws ScoreConflictException
     */
    public function edit(User $admin, Award $award, Team $team, User $judge, array $scores, array $known): void
    {
        DB::transaction(function () use ($admin, $award, $team, $judge, $scores, $known): void {
            $award = $this->lockOpen($award);
            $this->requireSubmitted($award, $team, $judge);
            $this->save($judge, $admin, $award, $team, [
                'award_id' => $award->id,
                'team_id' => $team->id,
                'submit' => true,
                'scores' => $scores,
                'known' => $known,
            ]);
        });
    }

    /**
     * Reopen a submitted sheet. Its scores stay out of the ranking until the judge submits again.
     */
    public function sendBack(User $admin, Award $award, Team $team, User $judge, ?string $note): void
    {
        DB::transaction(function () use ($admin, $award, $team, $judge, $note): void {
            $award = $this->lockOpen($award);
            $this->requireSubmitted($award, $team, $judge);

            if (Gate::forUser($judge)->denies('score', $award)) {
                $this->fail(__(':name cannot score this award right now. Set the event to Judging and check that they are still assigned to it.', ['name' => $judge->name]));
            }

            $this->recordFirstSubmission($award, $team, $judge);
            $this->sheet($award, $team, $judge)->update(['submitted_at' => null]);
            $this->record($award, $team, $judge, $admin, ScoreAction::Returned, $note);
        });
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
                $this->save($judge, $judge, $award, $team, $sheet);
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
        $submitted = $this->sheet($award, $team, $judge)
            ->whereNotNull('submitted_at')
            ->pluck('score', 'criterion_id')
            ->all();

        ksort($submitted);
        ksort($scores);

        return $submitted !== [] && $submitted === $scores;
    }

    /**
     * Save one judge's scores for a team. Every change to submitted scores is recorded.
     *
     * @param  SubmittedSheet  $sheet
     */
    private function save(User $judge, User $editor, Award $award, Team $team, array $sheet): void
    {
        ['scores' => $scores, 'submit' => $submit, 'known' => $known] = $sheet;
        $criteria = $award->activeCriteria()->get()->keyBy('id');
        $existing = $this->sheet($award, $team, $judge)->get()->keyBy('criterion_id');
        $wasSubmitted = $existing->contains(fn (Score $score): bool => $score->isSubmitted());

        if (array_diff(array_keys($scores), $criteria->keys()->all()) !== []) {
            $this->fail(__('The criteria for this award have changed. Reload the page and try again.'));
        }

        if ($wasSubmitted && ! $submit) {
            $this->fail(__('Scores for team #:number on :award are already submitted.', ['number' => $team->team_number, 'award' => __($award->name)]));
        }

        if ($wasSubmitted) {
            $this->recordFirstSubmission($award, $team, $judge);
        }

        $hasChanged = false;

        foreach ($criteria as $criterion) {
            $current = $existing->get($criterion->id);
            $stored = $current?->score;
            $value = array_key_exists($criterion->id, $scores)
                ? $scores[$criterion->id]
                : $stored;

            if ($stored !== $value && array_key_exists($criterion->id, $known) && ! in_array($stored, $known[$criterion->id], true)) {
                throw new ScoreConflictException(__('These scores were changed somewhere else after you opened them here.'));
            }

            if ($value === null) {
                if ($submit) {
                    $this->fail(__('Score every criterion for team #:number on :award before submitting.', ['number' => $team->team_number, 'award' => __($award->name)]));
                }

                $current?->delete();

                continue;
            }

            if ($value < 0 || $value > $criterion->max_score) {
                $this->fail(__(':criterion must be between 0 and :max.', ['criterion' => __($criterion->name), 'max' => $criterion->max_score]));
            }

            $hasChanged = $hasChanged || $stored !== $value;

            Score::query()->updateOrCreate([
                'award_id' => $award->id,
                'criterion_id' => $criterion->id,
                'team_id' => $team->id,
                'judge_id' => $judge->id,
            ], [
                'score' => $value,
                'submitted_at' => $submit ? ($current->submitted_at ?? now()) : null,
            ]);
        }

        if ($submit && ($hasChanged || ! $wasSubmitted)) {
            $this->record($award, $team, $judge, $editor, $wasSubmitted ? ScoreAction::Edited : ScoreAction::Submitted);
        }
    }

    /** @return Builder<Score> */
    private function sheet(Award $award, Team $team, User $judge): Builder
    {
        return Score::query()->where(['award_id' => $award->id, 'team_id' => $team->id, 'judge_id' => $judge->id]);
    }

    private function lockOpen(Award $award): Award
    {
        $award = Award::query()->lockForUpdate()->findOrFail($award->id);

        if ($award->is_locked || $award->is_finalized) {
            $this->fail(__('Unlock the award before changing its scores.'));
        }

        return $award;
    }

    private function requireSubmitted(Award $award, Team $team, User $judge): void
    {
        if ($this->sheet($award, $team, $judge)->whereNotNull('submitted_at')->doesntExist()) {
            $this->fail(__('This score sheet is not submitted. Refresh the page.'));
        }
    }

    /**
     * Sheets submitted before the history existed get their original scores recorded before they change.
     */
    private function recordFirstSubmission(Award $award, Team $team, User $judge): void
    {
        $hasHistory = ScoreRevision::query()
            ->where(['award_id' => $award->id, 'team_id' => $team->id, 'judge_id' => $judge->id])
            ->exists();

        if (! $hasHistory) {
            $submittedAt = $this->sheet($award, $team, $judge)->max('submitted_at');
            $this->record($award, $team, $judge, $judge, ScoreAction::Submitted, at: is_string($submittedAt) ? CarbonImmutable::parse($submittedAt) : null);
        }
    }

    private function record(Award $award, Team $team, User $judge, User $editor, ScoreAction $action, ?string $note = null, ?CarbonImmutable $at = null): void
    {
        ScoreRevision::query()->create([
            'award_id' => $award->id,
            'team_id' => $team->id,
            'judge_id' => $judge->id,
            'changed_by' => $editor->id,
            'action' => $action,
            'scores' => $this->sheet($award, $team, $judge)->with('criterion')->orderBy('criterion_id')->get()
                ->map(fn (Score $score): array => [
                    'criterion_id' => $score->criterion_id,
                    'name' => $score->criterion->name ?? '',
                    'score' => $score->score,
                ])->all(),
            'note' => $note,
            'created_at' => $at ?? now(),
        ]);
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['scores' => $message]);
    }
}
