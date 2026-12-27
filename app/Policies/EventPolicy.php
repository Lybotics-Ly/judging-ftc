<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;

class EventPolicy
{
    public function create(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    public function update(User $user, Event $event): bool
    {
        return $user->isAdmin() && $user->canAccessEvent($event);
    }

    public function coordinate(User $user, Event $event): bool
    {
        return $this->update($user, $event)
            || ($user->isAssistant() && $event->is_active && $user->canAccessEvent($event));
    }

    public function delete(User $user, Event $event): bool
    {
        return $user->isSuperAdmin();
    }

    public function restore(User $user, Event $event): bool
    {
        return $user->isSuperAdmin();
    }

    public function forceDelete(User $user, Event $event): bool
    {
        return $user->isSuperAdmin();
    }

    public function deliberate(User $user, Event $event): bool
    {
        return $user->canDeliberate($event);
    }
}
