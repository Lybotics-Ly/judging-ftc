<?php

namespace App\Models;

use Database\Factories\TeamFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['team_number', 'team_name', 'school_organization', 'city', 'state_province', 'country', 'is_rookie'])]
class Team extends Model
{
    /** @use HasFactory<TeamFactory> */
    use HasFactory;

    /** @return BelongsToMany<Event, $this> */
    public function events(): BelongsToMany
    {
        return $this->belongsToMany(Event::class)
            ->withPivot('is_active')
            ->withTimestamps();
    }

    /** @return HasMany<Score, $this> */
    public function scores(): HasMany
    {
        return $this->hasMany(Score::class);
    }

    /** @return HasMany<AwardAssignment, $this> */
    public function awardAssignments(): HasMany
    {
        return $this->hasMany(AwardAssignment::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'team_number' => 'integer',
            'is_rookie' => 'boolean',
        ];
    }
}
