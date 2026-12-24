<?php

namespace App\Models;

use Database\Factories\AwardTemplateFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'code', 'description', 'judging_guidelines', 'is_ranked', 'is_hierarchical', 'is_active', 'display_order'])]
class AwardTemplate extends Model
{
    /** @use HasFactory<AwardTemplateFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_ranked' => true,
        'is_hierarchical' => false,
        'is_active' => true,
        'display_order' => 0,
    ];

    /** @return HasMany<CriterionTemplate, $this> */
    public function criteriaTemplates(): HasMany
    {
        return $this->hasMany(CriterionTemplate::class)->orderBy('display_order')->orderBy('id');
    }

    /** @return HasMany<Award, $this> */
    public function awards(): HasMany
    {
        return $this->hasMany(Award::class);
    }

    /** @param array<string, mixed> $overrides */
    public function cloneForEvent(Event $event, array $overrides = []): Award
    {
        $award = Award::query()->create([
            'event_id' => $event->id,
            'award_template_id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'description' => $this->description,
            'is_ranked' => $this->is_ranked,
            'is_hierarchical' => $this->is_hierarchical,
            ...$overrides,
        ]);

        $this->criteriaTemplates->each->cloneForAward($award);

        return $award;
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_ranked' => 'boolean',
            'is_hierarchical' => 'boolean',
            'is_active' => 'boolean',
            'display_order' => 'integer',
        ];
    }
}
