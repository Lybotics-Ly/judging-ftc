<?php

namespace App\Http\Controllers;

use App\Models\Award;
use App\Models\Event;
use App\Models\Team;
use App\Models\User;
use App\Services\AwardRankingService;
use App\Services\FtcLiveExportService;
use App\Services\ScoreHistoryService;
use App\Support\Csv;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliberationController extends Controller
{
    public function __construct(
        private readonly AwardRankingService $rankings,
        private readonly ScoreHistoryService $history,
        private readonly FtcLiveExportService $ftcLive,
    ) {}

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        [$events, $event] = $this->selectEvent($request, $user);
        $awards = $event?->awards()->orderBy('name')->get() ?? new Collection;
        $award = $awards->find($request->integer('award'));
        $teamCount = $event?->activeTeams()->count() ?? 0;
        $winners = $award === null ? [] : $this->winners($award);

        return Inertia::render('deliberation/index', [
            'events' => $events->map(fn (Event $event): array => $event->only(['id', 'name'])),
            'awards' => $awards->map(fn (Award $award): array => $award->only(['id', 'name'])),
            'selection' => ['event' => $event?->id, 'award' => $award?->id],
            'award' => $award === null ? null : [
                ...$award->only(['id', 'name', 'is_ranked', 'is_locked', 'is_finalized']),
                'team_count' => $teamCount,
                'is_chosen_from_other_awards' => $award->isChosenFromOtherAwards(),
                'history' => $this->history->forAward($award),
                'returned_sheets' => $this->history->waitingForJudge($award),
                'levels' => $this->levels($award, $teamCount, $winners),
                'winners' => $winners,
                ...$this->rankings->evaluate($award),
            ],
        ]);
    }

    public function overview(Request $request, #[CurrentUser] User $user): Response
    {
        [$events, $event] = $this->selectEvent($request, $user);

        return Inertia::render('deliberation/overview', [
            'events' => $events->map(fn (Event $event): array => $event->only(['id', 'name'])),
            'selection' => ['event' => $event?->id],
            'awards' => $event === null ? [] : $this->summaries($event),
        ]);
    }

    public function assign(Request $request, Award $award, #[CurrentUser] User $user): RedirectResponse
    {
        $event = $award->event()->firstOrFail();
        $levels = $award->availableLevels($event->activeTeams()->count());

        /** @var array{team_id: int, level: int} $data */
        $data = $request->validate([
            'team_id' => ['required', 'integer', Rule::exists('event_team', 'team_id')->where('event_id', $event->id)->where('is_active', true)],
            'level' => ['required', 'integer', Rule::in(array_keys($levels))],
        ]);

        DB::transaction(function () use ($award, $data, $user): void {
            $this->lockOpen($award);
            $ranking = collect($this->rankings->evaluate($award)['rankings'])->firstWhere('team_id', (int) $data['team_id']);

            $comment = $award->awardAssignments()->where('team_id', $data['team_id'])->value('comment');

            $award->awardAssignments()
                ->where(fn ($query) => $query->where('level', (string) $data['level'])->orWhere('team_id', $data['team_id']))
                ->delete();

            $award->awardAssignments()->create([
                'team_id' => $data['team_id'],
                'level' => (string) $data['level'],
                'calculated_score' => $ranking['weighted_score'] ?? null,
                'rank' => $ranking['rank'] ?? null,
                'is_override' => ($ranking['rank'] ?? null) !== (int) $data['level'],
                'assigned_by' => $user->id,
                'comment' => $comment,
            ]);
        });

        $this->toast(__('Winner assigned.'));

        return back();
    }

    public function unassign(Award $award, int $level): RedirectResponse
    {
        DB::transaction(function () use ($award, $level): void {
            $this->lockOpen($award);
            $award->awardAssignments()->where('level', (string) $level)->delete();
        });

        $this->toast(__('Winner removed.'));

        return back();
    }

    public function comment(Request $request, Award $award, Team $team): RedirectResponse
    {
        /** @var array{comment: string|null} $data */
        $data = $request->validate(['comment' => ['present', 'nullable', 'string', 'max:2000']]);

        if ($award->awardAssignments()->where('team_id', $team->id)->update(['comment' => $data['comment']]) === 0) {
            throw ValidationException::withMessages(['comment' => __('This team is no longer a winner of this award. Refresh the page.')]);
        }

        $this->toast(__('Comment saved.'));

        return back();
    }

    public function lock(Award $award): RedirectResponse
    {
        $award->update(['is_locked' => true]);
        $this->toast(__('Award locked. Judges can no longer score it.'));

        return back();
    }

    public function unlock(Award $award): RedirectResponse
    {
        if ($award->is_finalized) {
            throw ValidationException::withMessages(['award' => __('A finalized award cannot be unlocked.')]);
        }

        $award->update(['is_locked' => false]);
        $this->toast(__('Award unlocked. Judges can score it again.'));

        return back();
    }

    public function finalize(Award $award): RedirectResponse
    {
        if (! $award->is_locked) {
            throw ValidationException::withMessages(['award' => __('Lock the award before finalizing it.')]);
        }

        DB::transaction(function () use ($award): void {
            $award->update(['is_finalized' => true]);
            $award->awardAssignments()->update(['is_finalized' => true]);
        });

        $this->toast(__('Award finalized.'));

        return back();
    }

    public function exportRankings(Award $award): StreamedResponse
    {
        $event = $award->event()->firstOrFail();
        $winners = collect($this->winners($award))->keyBy('team_id');

        $rows = array_map(fn (array $ranking): array => [
            $ranking['rank'],
            $ranking['team_number'],
            $ranking['team_name'],
            number_format($ranking['weighted_score'], 4),
            $ranking['completion'],
            __($ranking['variance']),
            $this->levelLabel($award, $winners->get($ranking['team_id'])['level'] ?? null),
            $ranking['is_rookie'] ? __('Yes') : __('No'),
        ], $this->rankings->evaluate($award)['rankings']);

        return Csv::download(
            "{$event->name} {$award->name} rankings",
            array_map(__(...), ['Rank', 'Team number', 'Team name', 'AHP score', 'Completion %', 'Variance', 'Assignment', 'Rookie']),
            $rows,
        );
    }

    public function exportOverview(Event $event): StreamedResponse
    {
        $rows = array_map(function (array $award): array {
            $winners = array_column($award['winners'], null, 'level');
            $top = $award['top_teams'][0] ?? null;

            return [
                __($award['name']),
                $award['code'],
                __($award['status']),
                $award['stats']['judges'],
                $award['stats']['completion'],
                ...array_map(fn (int $level): string => $this->teamLabel($winners[$level] ?? null), [1, 2, 3]),
                $this->teamLabel($top),
                $top === null ? '' : number_format($top['weighted_score'], 4),
            ];
        }, $this->summaries($event));

        return Csv::download(
            "{$event->name} all awards",
            array_map(__(...), ['Award', 'Code', 'Status', 'Judges', 'Completion %', '1st / winner', '2nd', '3rd', 'Top ranked team', 'Top score']),
            $rows,
        );
    }

    public function exportFtcLive(Event $event): StreamedResponse
    {
        $entries = $this->ftcLive->entries($event);

        return response()->streamDownload(
            function () use ($entries): void {
                echo json_encode($entries, JSON_THROW_ON_ERROR);
            },
            'awards_'.Str::slug($event->code).'.json',
            ['Content-Type' => 'application/json'],
        );
    }

    /** @return array{Collection<int, Event>, Event|null} */
    private function selectEvent(Request $request, User $user): array
    {
        $events = $user->deliberableEvents()->orderByDesc('event_date')->get();

        return [$events, $events->find($request->integer('event')) ?? ($events->count() === 1 ? $events->first() : null)];
    }

    private function lockOpen(Award $award): void
    {
        if (Award::query()->lockForUpdate()->findOrFail($award->id)->is_locked) {
            throw ValidationException::withMessages(['award' => __('Unlock the award before changing its winners.')]);
        }
    }

    /**
     * Allowed places, plus any place that still has a winner after the event got smaller.
     *
     * @param  list<array{level: int, ...}>  $winners
     * @return list<array{level: int, label: string, is_available: bool}>
     */
    private function levels(Award $award, int $teamCount, array $winners): array
    {
        $available = $award->availableLevels($teamCount);
        $levels = array_unique([...array_keys($available), ...array_column($winners, 'level')]);
        sort($levels);

        return array_map(fn (int $level): array => [
            'level' => $level,
            'label' => $this->placeName($available[$level] ?? null, $level),
            'is_available' => isset($available[$level]),
        ], $levels);
    }

    /** @return list<array{level: int, team_id: int, team_number: int, team_name: string, is_override: bool, comment: string|null}> */
    private function winners(Award $award): array
    {
        $winners = [];

        foreach ($award->awardAssignments()->with('team')->get()->sortBy('level') as $assignment) {
            if ($assignment->team !== null) {
                $winners[] = [
                    'level' => (int) $assignment->level,
                    'team_id' => $assignment->team->id,
                    'team_number' => $assignment->team->team_number,
                    'team_name' => $assignment->team->team_name,
                    'is_override' => $assignment->is_override,
                    'comment' => $assignment->comment,
                ];
            }
        }

        return $winners;
    }

    /** @return list<array<string, mixed>> */
    private function summaries(Event $event): array
    {
        $teamCount = $event->activeTeams()->count();

        $awards = $event->awards()->orderBy('name')->get();
        $ftcTypes = $this->ftcLive->match($awards);

        return array_values($awards->map(function (Award $award) use ($teamCount, $ftcTypes): array {
            $evaluation = $this->rankings->evaluate($award);
            $winners = $this->winners($award);

            return [
                ...$award->only(['id', 'name', 'code', 'is_locked', 'is_finalized']),
                'status' => $award->statusLabel(),
                'is_chosen_from_other_awards' => $award->isChosenFromOtherAwards(),
                'ftc_live_places' => isset($ftcTypes[$award->id]) ? $ftcTypes[$award->id]->places($teamCount) : 0,
                'levels' => $this->levels($award, $teamCount, $winners),
                'winners' => $winners,
                'stats' => $evaluation['stats'],
                'weights_valid' => $evaluation['weights_valid'],
                'scored_teams' => count($evaluation['rankings']),
                'top_teams' => array_map(
                    fn (array $ranking): array => array_intersect_key($ranking, array_flip(['team_id', 'team_number', 'team_name', 'weighted_score', 'rank'])),
                    array_slice($evaluation['rankings'], 0, 3),
                ),
            ];
        })->all());
    }

    private function levelLabel(Award $award, ?int $level): string
    {
        return match (true) {
            $level === null => '',
            ! $award->is_ranked => __('Winner'),
            default => $this->placeName(null, $level),
        };
    }

    private function placeName(?string $label, int $level): string
    {
        $label ??= Award::PLACE_LABELS[$level] ?? null;

        return $label === null ? __('Place :level', ['level' => $level]) : __($label);
    }

    /** @param array<string, mixed>|null $team */
    private function teamLabel(?array $team): string
    {
        return $team === null ? '' : "#{$team['team_number']} - {$team['team_name']}";
    }
}
