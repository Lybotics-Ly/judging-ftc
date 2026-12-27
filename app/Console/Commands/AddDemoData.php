<?php

namespace App\Console\Commands;

use App\Models\AwardTemplate;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

#[Signature('demo:add')]
#[Description('Add demo events, teams, judges, scores and winners')]
class AddDemoData extends Command
{
    public function handle(DemoDataSeeder $seeder): int
    {
        if (DemoDataSeeder::exists()) {
            $this->error('The demo accounts already exist. Reset the data first.');

            return self::FAILURE;
        }

        if (AwardTemplate::query()->where('is_active', true)->doesntExist()) {
            $this->error('Add at least one active award template first.');

            return self::FAILURE;
        }

        $password = Str::password(16, symbols: false);
        $seeder->run($password);

        $this->info('Demo data added. Every demo account uses this password:');
        $this->line($password);
        $this->line('Admins: '.implode(', ', array_keys(DemoDataSeeder::ADMINS)));
        $this->line('Judges: '.implode(', ', array_keys(DemoDataSeeder::JUDGES)));
        $this->line('Judging assistants: '.implode(', ', array_keys(DemoDataSeeder::ASSISTANTS)));

        return self::SUCCESS;
    }
}
