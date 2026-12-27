<?php

namespace Database\Seeders;

use App\Enums\EventStatus;
use App\Enums\QueueStatus;
use App\Enums\UserRole;
use App\Models\Award;
use App\Models\Event;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use App\Services\AwardRankingService;
use App\Services\EventService;
use App\Services\JudgingQueueService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * One event that is still being judged and one finished event, with scores, winners and comments.
 */
class DemoDataSeeder extends Seeder
{
    public const array ADMINS = [
        'admin@ftc.test' => 'Admin User',
        'islam@ftc.test' => 'Islam',
    ];

    public const array JUDGES = [
        'taha@ftc.test' => 'Taha',
        'hend@ftc.test' => 'Hend',
        'abdueslam@ftc.test' => 'Abdueslam',
        'mahmoud.mabrok@ftc.test' => 'Mahmoud Mabrok',
        'abdulraham.abukokat@ftc.test' => 'Abdulraham Abukokat',
    ];

    public const array ASSISTANTS = [
        'assistant@ftc.test' => 'Judging Assistant',
    ];

    private const array TEAMS = [
        [26252, 'TLC Cyber Knights Team', 'طرابلس'],
        [24805, 'Alnoor Robotics Team', 'طرابلس'],
        [26997, 'Protobyte Robotics Team', 'زوارة'],
        [19557, 'The astrolabe Robotics Team', 'طرابلس'],
        [25102, 'MechMasters Robotics Team', 'طرابلس'],
        [24398, 'LYBOTICS HYDRA Team', 'طرابلس'],
        [18498, 'LYBOTICS Change Team', 'طرابلس'],
        [19409, 'IKS Robotics Team', 'مصراتة'],
        [21411, 'LYBOTICS Taj Team', 'تاجوراء'],
        [18549, 'LYBOTICS Quanta Team', 'جنزور'],
        [28342, 'LYBOTICS Air Wizards Team', 'مصراتة'],
        [26254, 'LYBOTICS Scorpionz Team', 'طرابلس'],
        [19353, 'LYBOTICS Geniuses Team', 'طرابلس'],
        [26823, 'LYBOTICS Wolf Strikes Team', 'طرابلس'],
        [30642, 'LYBOTICS Glitchers Team', 'طرابلس'],
        [30707, 'Scarlet Scorp Robotics Team', 'طرابلس'],
        [34206, 'SMS Robotics Team', 'طرابلس'],
        [19455, 'LYBOTICS Zawia Team', 'الزاوية'],
        [33554, 'MS Robotics Team', 'طرابلس'],
        [32670, 'Ravens tech masters Team', 'طرابلس'],
        [19911, 'BIT Robotics Team', 'بني وليد'],
        [18486, 'LYBOTICS Royals Team', 'طرابلس'],
        [32933, 'Hespereds Robotics Team', 'بنغازي'],
        [26228, 'Void Vortex Robotics Team', 'درج'],
        [28787, 'Almaaly Robotics Team', 'طرابلس'],
        [34208, 'Ultima Generation', 'سبها'],
        [34204, 'Academy Robotics Team', 'طرابلس'],
        [30706, 'LYBOTICS Shadow Team', 'طبرق'],
        [33556, 'LYBOTICS WALL-E Team', 'بنغازي'],
        [26253, 'Cyber Gs Robotics Team', 'طرابلس'],
        [18432, 'D-MO Robotics Team', 'طرابلس'],
        [22231, 'IKS.DX Robotics Team', 'طرابلس'],
        [27346, 'B-Mo Robotics Team', 'طرابلس'],
        [21409, 'MKS Tiger Robotics Team', 'طرابلس'],
        [22786, 'Basida Robotics Team', 'زوارة'],
        [19910, 'ISM Tech Masters Team', 'طرابلس'],
        [19408, 'LYBOTICS Cavalay Team', 'طرابلس'],
    ];

    private const array COMMENTS = [
        'The team explained every design choice clearly and backed it with test results.',
        'A reliable robot and a portfolio that shows steady progress through the season.',
        'فريق متميز بروح التعاون والعمل الجماعي.',
    ];

    public function __construct(
        private readonly EventService $events,
        private readonly AwardRankingService $rankings,
        private readonly JudgingQueueService $queue,
    ) {}

    public static function exists(): bool
    {
        return User::query()->whereIn('email', array_keys([...self::ADMINS, ...self::JUDGES, ...self::ASSISTANTS]))->exists();
    }

    public function run(string $password = 'password'): void
    {
        DB::transaction(function () use ($password): void {
            $admins = $this->people(self::ADMINS, UserRole::Admin, $password);
            $judges = $this->people(self::JUDGES, UserRole::Judge, $password);
            $assistants = $this->people(self::ASSISTANTS, UserRole::Assistant, $password);
            $teams = $this->teams();

            $judging = $this->event([
                'name' => 'Tripoli Tournament (demo)',
                'code' => 'TRIPOLI-DEMO',
                'event_date' => now()->addMonth(),
                'location' => 'طرابلس',
                'status' => EventStatus::Judging,
            ], $admins, $judges, $teams);
            $this->score($judging, $judges->take(3), $teams->take(20));
            $this->score($judging, $judges->slice(3, 1), $teams->take(5), submitted: false);

            $judging->users()->attach($assistants->modelKeys());
            $this->queueTeams($judging, $assistants->firstOrFail());

            $finished = $this->event([
                'name' => 'Benghazi Scrimmage (demo)',
                'code' => 'BENGHAZI-DEMO',
                'event_date' => now()->subMonth(),
                'location' => 'بنغازي',
                'status' => EventStatus::Completed,
            ], $admins, $judges->take(3), $teams->take(12));
            $this->score($finished, $judges->take(3), $teams->take(12));
            $this->finalize($finished, $admins->firstOrFail());
        });
    }

    /**
     * @param  array<string, string>  $people
     * @return Collection<int, User>
     */
    private function people(array $people, UserRole $role, string $password): Collection
    {
        $hash = Hash::make($password);
        $users = new Collection;

        foreach ($people as $email => $name) {
            $users->push(User::query()->create(['name' => $name, 'email' => $email, 'password' => $hash, 'role' => $role]));
        }

        return $users;
    }

    /** @return Collection<int, Team> */
    private function teams(): Collection
    {
        $teams = new Collection;

        foreach (self::TEAMS as [$number, $name, $city]) {
            $teams->push(Team::query()->firstOrCreate(
                ['team_number' => $number],
                ['team_name' => $name, 'city' => $city, 'country' => 'Libya', 'is_rookie' => $number > 33000],
            ));
        }

        return $teams;
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  Collection<int, User>  $admins
     * @param  Collection<int, User>  $judges
     * @param  Collection<int, Team>  $teams
     */
    private function event(array $attributes, Collection $admins, Collection $judges, Collection $teams): Event
    {
        $event = Event::query()->create([...$attributes, 'description' => 'Demo data']);
        $this->events->initializeEvent($event);
        $event->teams()->attach($teams->modelKeys(), ['is_active' => true]);
        $event->users()->attach($admins->modelKeys(), ['can_score' => false, 'can_deliberate' => true]);
        $event->users()->attach($judges->modelKeys(), ['can_score' => true, 'can_deliberate' => false]);
        $event->awards()->get()->reject(fn (Award $award): bool => $award->isChosenFromOtherAwards())->each(fn (Award $award) => $award->judges()->attach($judges->modelKeys()));

        return $event;
    }

    private function queueTeams(Event $event, User $assistant): void
    {
        $this->queue->setRooms($event, 3);
        $teams = $event->activeTeams()->orderBy('team_number')->take(7)->get();

        foreach ($teams as $index => $team) {
            if ($index === 6) {
                $this->queue->move($event, $team, QueueStatus::Absent, null);

                continue;
            }

            $this->queue->move($event, $team, QueueStatus::InRoom, $index % 3 + 1);

            if ($index < 4) {
                $this->queue->move($event, $team, QueueStatus::Done, null);
            }
        }

        $event->teamNotes()->create(['team_id' => $teams->firstOrFail()->id, 'user_id' => $assistant->id, 'body' => 'الفريق جاهز ومعه ملف المشروع.']);
        $event->teamNotes()->create(['team_id' => $teams->last()?->id, 'user_id' => $assistant->id, 'body' => 'Still in the pit. The mentor will bring them.']);
    }

    /**
     * @param  Collection<int, User>  $judges
     * @param  Collection<int, Team>  $teams
     */
    private function score(Event $event, Collection $judges, Collection $teams, bool $submitted = true): void
    {
        $rows = [];

        foreach ($event->awards()->with('criteria')->get() as $award) {
            foreach ($teams as $team) {
                $strength = crc32("{$award->code}-{$team->team_number}") % 50 / 100 + 0.45;

                foreach ($award->criteria as $criterion) {
                    foreach ($judges as $judge) {
                        $opinion = crc32("{$judge->email}-{$criterion->id}-{$team->id}") % 3 - 1;
                        $rows[] = [
                            'award_id' => $award->id,
                            'criterion_id' => $criterion->id,
                            'team_id' => $team->id,
                            'judge_id' => $judge->id,
                            'score' => max(0, min($criterion->max_score, (int) round($criterion->max_score * $strength) + $opinion)),
                            'submitted_at' => $submitted ? now() : null,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ];
                    }
                }
            }
        }

        foreach (array_chunk($rows, 500) as $chunk) {
            Score::query()->insert($chunk);
        }
    }

    private function finalize(Event $event, User $admin): void
    {
        $teamCount = $event->activeTeams()->count();

        foreach ($event->awards()->get() as $index => $award) {
            $levels = array_keys($award->availableLevels($teamCount));

            foreach (array_slice($this->rankings->evaluate($award)['rankings'], 0, count($levels)) as $position => $ranking) {
                $award->awardAssignments()->create([
                    'team_id' => $ranking['team_id'],
                    'level' => (string) $levels[$position],
                    'calculated_score' => $ranking['weighted_score'],
                    'rank' => $ranking['rank'],
                    'is_finalized' => true,
                    'assigned_by' => $admin->id,
                    'comment' => self::COMMENTS[$index % count(self::COMMENTS)],
                ]);
            }

            $award->update(['is_locked' => true, 'is_finalized' => true]);
        }
    }
}
