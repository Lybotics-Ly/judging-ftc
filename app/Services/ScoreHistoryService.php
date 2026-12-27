<?php

namespace App\Services;

use App\Enums\ScoreAction;
use App\Models\Award;
use App\Models\ScoreRevision;

/**
 * @phpstan-type HistoryEntry array{id: int, team_id: int, judge: string, editor: string|null, action: string, note: string|null, at: string, changes: list<array{name: string, from: int|null, to: int}>}
 */
class ScoreHistoryService
{
    /**
     * Every recorded step for an award, newest first, with the scores that differ from the step before.
     *
     * @return list<HistoryEntry>
     */
    public function forAward(Award $award): array
    {
        $previous = [];
        $entries = [];

        foreach ($award->scoreRevisions()->with(['judge', 'editor'])->orderBy('id')->get() as $revision) {
            $key = "{$revision->team_id}-{$revision->judge_id}";
            $before = $previous[$key] ?? null;
            $previous[$key] = array_column($revision->scores, 'score', 'criterion_id');

            $entries[] = [
                'id' => $revision->id,
                'team_id' => $revision->team_id,
                'judge' => $revision->judge->name ?? '',
                'editor' => $revision->editor?->name,
                'action' => $revision->action->value,
                'note' => $revision->note,
                'at' => $revision->created_at->toIso8601String(),
                'changes' => $before === null ? [] : $this->changes($before, $revision),
            ];
        }

        return array_reverse($entries);
    }

    /**
     * Sheets that were sent back and are not submitted again yet.
     *
     * @return list<array{id: int, team_number: int, judge: string, note: string|null}>
     */
    public function waitingForJudge(Award $award): array
    {
        $sheets = [];

        foreach ($award->scoreRevisions()->latestPerSheet()->where('action', ScoreAction::Returned)->with(['judge', 'team'])->get() as $revision) {
            if ($revision->team !== null && $revision->judge !== null) {
                $sheets[] = [
                    'id' => $revision->id,
                    'team_number' => $revision->team->team_number,
                    'judge' => $revision->judge->name,
                    'note' => $revision->note,
                ];
            }
        }

        return $sheets;
    }

    /**
     * @param  array<int, int>  $before
     * @return list<array{name: string, from: int|null, to: int}>
     */
    private function changes(array $before, ScoreRevision $revision): array
    {
        $changes = [];

        foreach ($revision->scores as ['criterion_id' => $criterionId, 'name' => $name, 'score' => $score]) {
            $from = $before[$criterionId] ?? null;

            if ($from !== $score) {
                $changes[] = ['name' => $name, 'from' => $from, 'to' => $score];
            }
        }

        return $changes;
    }
}
