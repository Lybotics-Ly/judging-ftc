<?php

namespace App\Models;

use App\Enums\EventStatus;
use App\Enums\UserRole;
use Carbon\CarbonImmutable;
use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property CarbonImmutable $event_date
 * @property EventStatus $status
 */
#[Fillable(['name', 'code', 'description', 'event_date', 'location', 'status', 'is_active', 'judging_rooms', 'settings'])]
class Event extends Model
{
    /** @use HasFactory<EventFactory> */
    use HasFactory, SoftDeletes;

    /** @var array<string, mixed> */
    protected $attributes = ['status' => 'planning', 'is_active' => true, 'judging_rooms' => 0];

    /** @return BelongsToMany<Team, $this> */
    public function teams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class)
            ->withPivot('is_active')
            ->withTimestamps();
    }

    /** @return BelongsToMany<Team, $this> */
    public function activeTeams(): BelongsToMany
    {
        return $this->teams()->wherePivot('is_active', true);
    }

    /** @return HasMany<Award, $this> */
    public function awards(): HasMany
    {
        return $this->hasMany(Award::class);
    }

    /** @return BelongsToMany<User, $this, EventUser> */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'event_user')
            ->using(EventUser::class)
            ->withPivot(['can_score', 'can_deliberate'])
            ->withTimestamps();
    }

    /** @return BelongsToMany<User, $this, EventUser> */
    public function judges(): BelongsToMany
    {
        return $this->users()
            ->wherePivot('can_score', true)
            ->where('users.role', UserRole::Judge->value);
    }

    /** @return HasMany<QueueEntry, $this> */
    public function queueEntries(): HasMany
    {
        return $this->hasMany(QueueEntry::class);
    }

    /** @return HasMany<TeamNote, $this> */
    public function teamNotes(): HasMany
    {
        return $this->hasMany(TeamNote::class);
    }

    public function acceptsScores(): bool
    {
        return $this->is_active && $this->status === EventStatus::Judging;
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'status' => EventStatus::class,
            'is_active' => 'boolean',
            'judging_rooms' => 'integer',
            'settings' => 'array',
        ];
    }
}
