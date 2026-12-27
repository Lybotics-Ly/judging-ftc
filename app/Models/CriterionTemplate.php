<?php

namespace App\Models;

use Database\Factories\CriterionTemplateFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['award_template_id', 'name', 'description', 'weight', 'max_score', 'display_order'])]
class CriterionTemplate extends Model
{
    /** @use HasFactory<CriterionTemplateFactory> */
    use HasFactory;

    /** @return BelongsTo<AwardTemplate, $this> */
    public function awardTemplate(): BelongsTo
    {
        return $this->belongsTo(AwardTemplate::class);
    }

    public function cloneForAward(Award $award): Criterion
    {
        return Criterion::query()->create([
            'award_id' => $award->id,
            'criterion_template_id' => $this->id,
            ...$this->only(['name', 'description', 'weight', 'max_score', 'display_order']),
        ]);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'weight' => 'decimal:2',
            'max_score' => 'integer',
            'display_order' => 'integer',
        ];
    }
}
