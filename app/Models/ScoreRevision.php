<?php

namespace App\Models;

use App\Enums\ScoreAction;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One step in the history of a judge's score sheet, with every score as it was after that step.
 *
 * @property ScoreAction $action
 * @property list<array{criterion_id: int, name: string, score: int}> $scores
 * @property CarbonImmutable $created_at
 */
#[Fillable(['award_id', 'team_id', 'judge_id', 'changed_by', 'action', 'scores', 'note', 'created_at'])]
class ScoreRevision extends Model
{
    /** @return BelongsTo<Team, $this> */
    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    /** @return BelongsTo<User, $this> */
    public function judge(): BelongsTo
    {
        return $this->belongsTo(User::class, 'judge_id');
    }

    /** @return BelongsTo<User, $this> */
    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function latestPerSheet(Builder $query): void
    {
        $query->whereIn('id', self::query()->selectRaw('max(id)')->groupBy(['award_id', 'team_id', 'judge_id']));
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'action' => ScoreAction::class,
            'scores' => 'array',
        ];
    }
}
