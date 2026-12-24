<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function update(User $user, User $target): bool
    {
        return in_array($target->role, $user->role->assignableRoles(), true);
    }

    public function delete(User $user, User $target): bool
    {
        return ! $user->is($target) && $this->update($user, $target);
    }
}
