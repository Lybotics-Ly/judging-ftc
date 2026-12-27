<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Fortify lowercases the email at login, so mixed-case emails saved by the Filament app must match.
     */
    public function up(): void
    {
        DB::table('users')->orderBy('id')->each(function (object $user): void {
            $email = mb_strtolower($user->email);

            if ($email !== $user->email && DB::table('users')->where('email', $email)->where('id', '!=', $user->id)->doesntExist()) {
                DB::table('users')->where('id', $user->id)->update(['email' => $email]);
            }
        });
    }

    public function down(): void {}
};
