<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('score_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('award_id')->constrained()->cascadeOnDelete();
            $table->foreignId('team_id')->constrained()->cascadeOnDelete();
            $table->foreignId('judge_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action');
            $table->json('scores');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['award_id', 'team_id', 'judge_id']);
            $table->index('judge_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('score_revisions');
    }
};
