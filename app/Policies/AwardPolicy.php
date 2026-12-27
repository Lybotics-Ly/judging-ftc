<?php

namespace App\Policies;

use App\Models\Award;
use App\Models\User;

class AwardPolicy
{
    public function update(User $user, Award $award): bool
    {
        return $award->event !== null && $user->can('update', $award->event);
    }

    public function delete(User $user, Award $award): bool
    {
        return $user->isSuperAdmin();
    }

    public function score(User $user, Award $award): bool
    {
        return $award->canBeScored()
            && $award->event !== null
            && $award->event->judges()->whereKey($user->id)->exists()
            && $award->judges()->whereKey($user->id)->exists();
    }

    public function deliberate(User $user, Award $award): bool
    {
        return $award->event !== null && $user->canDeliberate($award->event);
    }
}
