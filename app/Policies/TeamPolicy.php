<?php

namespace App\Policies;

use App\Models\Team;
use App\Models\User;

class TeamPolicy
{
    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, Team $team): bool
    {
        return $user->isSuperAdmin()
            || ($user->isAdmin() && $user->accessibleEvents()->whereRelation('teams', 'teams.id', $team->id)->exists());
    }

    public function delete(User $user, Team $team): bool
    {
        return $user->isSuperAdmin();
    }
}
