<?php

use App\Enums\EventStatus;
use App\Enums\UserRole;
use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\AwardTemplate;
use App\Models\Event;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Database\Seeders\FtcAwardTemplatesSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

test('demo data is added once, with a password that is not the public one', function () {
    $this->seed(FtcAwardTemplatesSeeder::class);

    $this->artisan('demo:add')->assertSuccessful();
    $this->artisan('demo:add')->assertFailed();

    $judge = User::query()->where('role', UserRole::Judge)->firstOrFail();
    $finished = Event::query()->where('status', EventStatus::Completed)->sole();

    expect(Hash::check('password', $judge->password))->toBeFalse()
        ->and(Event::query()->count())->toBe(2)
        ->and($finished->awards()->where('is_finalized', false)->count())->toBe(0)
        ->and($finished->awards()->whereDoesntHave('awardAssignments')->count())->toBe(0);
});

test('a reset keeps only super admins and award templates', function () {
    $this->seed(FtcAwardTemplatesSeeder::class);
    $this->artisan('demo:add');
    Event::query()->firstOrFail()->delete();
    $superAdmin = User::factory()->superAdmin()->create();
    $templates = AwardTemplate::query()->count();

    $this->actingAs($superAdmin)->delete('/settings/data', ['confirmation' => 'RESET', 'password' => 'password'])
        ->assertSessionHasNoErrors()->assertRedirect('/dashboard');

    expect(User::query()->pluck('id')->all())->toBe([$superAdmin->id])
        ->and(AwardTemplate::query()->count())->toBe($templates)
        ->and(array_sum(array_map(fn (string $model): int => $model::query()->withoutGlobalScopes()->count(), [Event::class, Team::class, Award::class, Score::class, AwardAssignment::class])))->toBe(0)
        ->and(array_sum(array_map(fn (string $table): int => DB::table($table)->count(), ['criteria', 'event_user', 'event_team', 'award_judge', 'score_revisions', 'queue_entries', 'team_notes'])))->toBe(0);

    $this->artisan('demo:add')->assertSuccessful();
});

test('a reset needs the word, the password and a super admin', function () {
    $data = judgingEvent();
    $payload = ['confirmation' => 'RESET', 'password' => 'password'];
    $superAdmin = User::factory()->superAdmin()->create();

    $this->actingAs($superAdmin)->delete('/settings/data', [...$payload, 'confirmation' => 'reset'])->assertSessionHasErrors('confirmation');
    $this->actingAs($superAdmin)->delete('/settings/data', [...$payload, 'password' => 'wrong'])->assertSessionHasErrors('password');

    foreach ([adminFor($data['event']), $data['judge']] as $person) {
        $this->actingAs($person)->get('/settings/data')->assertForbidden();
        $this->actingAs($person)->delete('/settings/data', $payload)->assertForbidden();
    }

    expect(Event::query()->count())->toBe(1);
});
