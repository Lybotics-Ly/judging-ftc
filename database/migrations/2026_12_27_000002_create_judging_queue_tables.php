<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->unsignedSmallInteger('judging_rooms')->default(0);
        });

        Schema::create('queue_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('team_id')->constrained()->cascadeOnDelete();
            $table->string('status')->default('waiting');
            $table->unsignedSmallInteger('room')->nullable();
            $table->integer('position');
            $table->timestamp('entered_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->unique(['event_id', 'team_id']);
        });

        Schema::create('team_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('team_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('body');
            $table->timestamps();

            $table->index(['event_id', 'team_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_notes');
        Schema::dropIfExists('queue_entries');
        Schema::table('events', function (Blueprint $table) {
            $table->dropColumn('judging_rooms');
        });
    }
};
