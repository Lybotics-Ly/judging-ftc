<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class DevUserSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(FtcAwardTemplatesSeeder::class);

        User::query()->create([
            'name' => 'Mohamed Elkmeshi',
            'email' => 'melkmeshi@ftc.test',
            'password' => 'password',
            'role' => UserRole::SuperAdmin,
        ]);

        $this->call(DemoDataSeeder::class);

        $this->command->info('Every demo account uses the password "password":');
        $this->command->info('  Super admin: melkmeshi@ftc.test');
        $this->command->info('  Admins: '.implode(', ', array_keys(DemoDataSeeder::ADMINS)));
        $this->command->info('  Judges: '.implode(', ', array_keys(DemoDataSeeder::JUDGES)));
        $this->command->info('  Judging assistants: '.implode(', ', array_keys(DemoDataSeeder::ASSISTANTS)));
    }
}
