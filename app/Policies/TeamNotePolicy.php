<?php

namespace App\Policies;

use App\Models\TeamNote;
use App\Models\User;

class TeamNotePolicy
{
    public function delete(User $user, TeamNote $note): bool
    {
        return $note->event !== null
            && $user->can('coordinate', $note->event)
            && ($user->isAdmin() || $note->user_id === $user->id);
    }
}
