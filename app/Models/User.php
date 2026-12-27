<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property UserRole $role
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read EventUser $pivot
 */
#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /** @var array<string, string> */
    protected $attributes = ['role' => 'judge'];

    /** @return BelongsToMany<Event, $this, EventUser> */
    public function events(): BelongsToMany
    {
        return $this->belongsToMany(Event::class, 'event_user')
            ->using(EventUser::class)
            ->withPivot(['can_score', 'can_deliberate'])
            ->withTimestamps();
    }

    /** @return HasMany<Score, $this> */
    public function scores(): HasMany
    {
        return $this->hasMany(Score::class, 'judge_id');
    }

    /** @return BelongsToMany<Award, $this> */
    public function awards(): BelongsToMany
    {
        return $this->belongsToMany(Award::class, 'award_judge', 'user_id', 'award_id')
            ->withTimestamps();
    }

    public function isJudge(): bool
    {
        return $this->role === UserRole::Judge;
    }

    public function isAssistant(): bool
    {
        return $this->role === UserRole::Assistant;
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, [UserRole::Admin, UserRole::SuperAdmin], true);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === UserRole::SuperAdmin;
    }

    public function canAccessEvent(Event $event): bool
    {
        return $this->isSuperAdmin() || $this->events()->whereKey($event->id)->exists();
    }

    public function canDeliberate(Event $event): bool
    {
        return $this->isAdmin() && $this->deliberableEvents()->whereKey($event->id)->exists();
    }

    /** @return Builder<Event> */
    public function accessibleEvents(): Builder
    {
        return Event::query()->when(
            ! $this->isSuperAdmin(),
            fn (Builder $query) => $query->whereHas('users', fn (Builder $users) => $users->whereKey($this->id)),
        );
    }

    /** @return Builder<Event> */
    public function deliberableEvents(): Builder
    {
        return Event::query()->when(
            ! $this->isSuperAdmin(),
            fn (Builder $query) => $query->whereHas('users', fn (Builder $users) => $users->whereKey($this->id)->where('event_user.can_deliberate', true)),
        );
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'role' => UserRole::class,
        ];
    }
}
