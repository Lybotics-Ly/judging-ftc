<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Event;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class DataResetService
{
    /** @return array{events: int, teams: int, accounts: int} */
    public function counts(): array
    {
        return [
            'events' => Event::withTrashed()->count(),
            'teams' => Team::query()->count(),
            'accounts' => $this->removableAccounts()->count(),
        ];
    }

    /**
     * Awards, scores, winners and assignments are removed with their event through foreign keys.
     */
    public function reset(): void
    {
        DB::transaction(function (): void {
            Event::withTrashed()->forceDelete();
            Team::query()->delete();
            DB::table('sessions')->whereIn('user_id', $this->removableAccounts()->select('id'))->delete();
            $this->removableAccounts()->delete();
        });
    }

    /** @return Builder<User> */
    private function removableAccounts(): Builder
    {
        return User::query()->where('role', '!=', UserRole::SuperAdmin);
    }
}
