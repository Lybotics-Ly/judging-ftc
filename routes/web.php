<?php

use App\Http\Controllers\AwardController;
use App\Http\Controllers\AwardTemplateController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliberationController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\EventPersonController;
use App\Http\Controllers\JudgeAssignmentController;
use App\Http\Controllers\JudgeScoreController;
use App\Http\Controllers\JudgingQueueController;
use App\Http\Controllers\ScoringController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard')->name('home');
Route::redirect('admin', '/dashboard');
Route::redirect('judge', '/scoring');

Route::middleware('auth')->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::middleware('can:judge')->group(function () {
        Route::get('scoring', [ScoringController::class, 'index'])->name('scoring.index');
        Route::post('scoring', [ScoringController::class, 'store'])->name('scoring.store');
    });

    Route::prefix('queue')->name('queue.')->middleware('can:coordinate-queue')->group(function () {
        Route::get('/', [JudgingQueueController::class, 'index'])->name('index');
        Route::delete('notes/{note}', [JudgingQueueController::class, 'destroyNote'])->name('notes.destroy');

        Route::prefix('events/{event}')->middleware('can:coordinate,event')->group(function () {
            Route::put('rooms', [JudgingQueueController::class, 'rooms'])->name('rooms');
            Route::put('teams/{team}', [JudgingQueueController::class, 'move'])->name('move');
            Route::put('teams/{team}/position', [JudgingQueueController::class, 'reorder'])->name('reorder');
            Route::post('teams/{team}/notes', [JudgingQueueController::class, 'storeNote'])->name('notes.store');
        });
    });

    Route::middleware('can:administer')->group(function () {
        Route::get('deliberation', [DeliberationController::class, 'index'])->name('deliberation.index');
        Route::get('deliberation/overview', [DeliberationController::class, 'overview'])->name('deliberation.overview');
        Route::get('deliberation/events/{event}/export', [DeliberationController::class, 'exportOverview'])->can('deliberate', 'event')->name('deliberation.export-overview');

        Route::get('deliberation/events/{event}/export-ftc-live', [DeliberationController::class, 'exportFtcLive'])->can('deliberate', 'event')->name('deliberation.export-ftc-live');

        Route::prefix('deliberation/awards/{award}')->name('deliberation.')->middleware('can:deliberate,award')->group(function () {
            Route::get('export', [DeliberationController::class, 'exportRankings'])->name('export-rankings');
            Route::post('winners', [DeliberationController::class, 'assign'])->name('assign');
            Route::delete('winners/{level}', [DeliberationController::class, 'unassign'])->whereNumber('level')->name('unassign');
            Route::put('winners/{team}/comment', [DeliberationController::class, 'comment'])->name('comment');
            Route::put('teams/{team}/judges/{judge}/scores', [JudgeScoreController::class, 'update'])->name('scores.update');
            Route::post('teams/{team}/judges/{judge}/send-back', [JudgeScoreController::class, 'sendBack'])->name('scores.send-back');
            Route::post('lock', [DeliberationController::class, 'lock'])->name('lock');
            Route::post('unlock', [DeliberationController::class, 'unlock'])->name('unlock');
            Route::post('finalize', [DeliberationController::class, 'finalize'])->name('finalize');
        });

        Route::resource('events', EventController::class)->except('show');
        Route::post('events/{event}/restore', [EventController::class, 'restore'])->withTrashed()->name('events.restore');
        Route::delete('events/{event}/force', [EventController::class, 'forceDestroy'])->withTrashed()->name('events.force-destroy');
        Route::post('events/{event}/awards', [EventController::class, 'initializeAwards'])->name('events.initialize-awards');
        Route::get('events/{event}/judge-assignments', [JudgeAssignmentController::class, 'edit'])->name('events.assignments.edit');
        Route::put('events/{event}/judge-assignments', [JudgeAssignmentController::class, 'update'])->name('events.assignments.update');
        Route::post('events/{event}/people', [EventPersonController::class, 'store'])->name('events.people.store');
        Route::patch('events/{event}/people/{person}', [EventPersonController::class, 'update'])->name('events.people.update');
        Route::delete('events/{event}/people/{person}', [EventPersonController::class, 'destroy'])->name('events.people.destroy');

        Route::resource('teams', TeamController::class)->except('show');
        Route::resource('awards', AwardController::class)->except('show');
        Route::resource('award-templates', AwardTemplateController::class)->except('show');

        Route::post('users/assign-awards', [UserController::class, 'assignAwards'])->name('users.assign-awards');
        Route::resource('users', UserController::class)->except('show')->parameters(['users' => 'person']);
    });
});

require __DIR__.'/settings.php';
