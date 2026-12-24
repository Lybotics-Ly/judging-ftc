<?php

namespace App\Models;

use Database\Factories\AwardAssignmentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['award_id', 'team_id', 'level', 'calculated_score', 'rank', 'is_finalized', 'is_override', 'assigned_by', 'notes', 'comment'])]
class AwardAssignment extends Model
{
    /** @use HasFactory<AwardAssignmentFactory> */
    use HasFactory;

    /** @return BelongsTo<Award, $this> */
    public function award(): BelongsTo
    {
        return $this->belongsTo(Award::class);
    }

    /** @return BelongsTo<Team, $this> */
    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    /** @return BelongsTo<User, $this> */
    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'calculated_score' => 'decimal:4',
            'rank' => 'integer',
            'is_finalized' => 'boolean',
            'is_override' => 'boolean',
        ];
    }
}
