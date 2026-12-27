<?php

namespace App\Models;

use App\Enums\FtcAwardType;
use Database\Factories\AwardFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['event_id', 'award_template_id', 'name', 'code', 'description', 'is_ranked', 'is_hierarchical', 'is_locked', 'is_finalized'])]
class Award extends Model
{
    /** @use HasFactory<AwardFactory> */
    use HasFactory;

    public const array PLACE_LABELS = [1 => '1st', 2 => '2nd', 3 => '3rd'];

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_ranked' => true,
        'is_hierarchical' => false,
        'is_locked' => false,
        'is_finalized' => false,
    ];

    /** @return BelongsTo<Event, $this> */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    /** @return BelongsTo<AwardTemplate, $this> */
    public function awardTemplate(): BelongsTo
    {
        return $this->belongsTo(AwardTemplate::class);
    }

    /** @return HasMany<Criterion, $this> */
    public function criteria(): HasMany
    {
        return $this->hasMany(Criterion::class);
    }

    /** @return HasMany<Criterion, $this> */
    public function activeCriteria(): HasMany
    {
        return $this->criteria()->where('is_active', true)->orderBy('display_order')->orderBy('id');
    }

    /** @return HasMany<Score, $this> */
    public function scores(): HasMany
    {
        return $this->hasMany(Score::class);
    }

    /** @return HasMany<ScoreRevision, $this> */
    public function scoreRevisions(): HasMany
    {
        return $this->hasMany(ScoreRevision::class);
    }

    /** @return BelongsToMany<User, $this> */
    public function judges(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'award_judge', 'award_id', 'user_id')
            ->withTimestamps();
    }

    /** @return HasMany<AwardAssignment, $this> */
    public function awardAssignments(): HasMany
    {
        return $this->hasMany(AwardAssignment::class);
    }

    /**
     * Inspire is chosen from the results of the other awards. It is only scored on its own if someone gives it criteria.
     */
    public function isChosenFromOtherAwards(): bool
    {
        return FtcAwardType::guess($this->code, $this->name) === FtcAwardType::Inspire
            && $this->activeCriteria()->doesntExist();
    }

    public function canBeScored(): bool
    {
        return ! $this->is_locked && ($this->event?->acceptsScores() ?? false);
    }

    /**
     * Placement levels allowed for the event size, using the FTC Live limits so its import accepts every winner.
     *
     * @return array<int, string>
     */
    public function availableLevels(int $teamCount): array
    {
        if (! $this->is_ranked) {
            return [1 => 'Winner'];
        }

        $places = FtcAwardType::guess($this->code, $this->name)?->places($teamCount) ?? FtcAwardType::standardPlaces($teamCount);

        return array_slice(self::PLACE_LABELS, 0, $places, true);
    }

    public function statusLabel(): string
    {
        return match (true) {
            $this->is_finalized => 'Finalized',
            $this->is_locked => 'Locked',
            default => 'Open',
        };
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_ranked' => 'boolean',
            'is_hierarchical' => 'boolean',
            'is_locked' => 'boolean',
            'is_finalized' => 'boolean',
        ];
    }
}
