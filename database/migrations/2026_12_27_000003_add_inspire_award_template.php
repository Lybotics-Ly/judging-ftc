<?php

use App\Enums\FtcAwardType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * New installations get the template from the seeder.
     */
    public function up(): void
    {
        $templates = DB::table('award_templates')->get(['code', 'name']);

        if ($templates->isEmpty() || $templates->contains(fn (object $template): bool => FtcAwardType::guess($template->code, $template->name) === FtcAwardType::Inspire)) {
            return;
        }

        DB::table('award_templates')->insert([
            'name' => 'Inspire Award',
            'code' => 'inspire',
            'description' => 'Celebrates the strongest qualities of all the judged awards. The winner is a top contender in several of them and a role model for other teams.',
            'judging_guidelines' => 'A contender must submit a portfolio, be strong in at least one robot award, one team award and the Think Award, be positive and inclusive, and be able to share its experience with the judges.',
            'is_ranked' => true,
            'is_hierarchical' => true,
            'is_active' => true,
            'display_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void {}
};
