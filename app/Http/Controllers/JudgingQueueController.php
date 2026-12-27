<?php

namespace App\Http\Controllers;

use App\Enums\QueueStatus;
use App\Models\Event;
use App\Models\Team;
use App\Models\TeamNote;
use App\Models\User;
use App\Services\JudgingQueueService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class JudgingQueueController extends Controller
{
    public function __construct(private readonly JudgingQueueService $queue) {}

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        $events = $user->accessibleEvents()->orderByDesc('event_date')->get()
            ->filter(fn (Event $event): bool => $user->can('coordinate', $event));
        $event = $events->find($request->integer('event')) ?? ($events->count() === 1 ? $events->first() : null);

        return Inertia::render('queue/index', [
            'events' => $events->values()->map(fn (Event $event): array => $event->only(['id', 'name'])),
            'selection' => ['event' => $event?->id],
            'queue' => $event === null ? null : $this->queue->describe($event, $user),
            'max_rooms' => JudgingQueueService::MAX_ROOMS,
        ]);
    }

    public function rooms(Request $request, Event $event): RedirectResponse
    {
        /** @var array{rooms: int|string} $data */
        $data = $request->validate(['rooms' => ['required', 'integer', 'min:0', 'max:'.JudgingQueueService::MAX_ROOMS]]);
        $this->queue->setRooms($event, (int) $data['rooms']);

        return back();
    }

    public function move(Request $request, Event $event, Team $team): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(QueueStatus::class)],
            'room' => ['nullable', 'integer', 'required_if:status,'.QueueStatus::InRoom->value],
        ]);

        $this->queue->move($event, $team, QueueStatus::from($data['status']), isset($data['room']) ? (int) $data['room'] : null);

        return back();
    }

    public function reorder(Request $request, Event $event, Team $team): RedirectResponse
    {
        /** @var array{direction: 'first'|'up'|'down'} $data */
        $data = $request->validate(['direction' => ['required', Rule::in(['first', 'up', 'down'])]]);
        $this->queue->reorder($event, $team, $data['direction']);

        return back();
    }

    public function storeNote(Request $request, Event $event, Team $team, #[CurrentUser] User $user): RedirectResponse
    {
        /** @var array{body: string} $data */
        $data = $request->validate(['body' => ['required', 'string', 'max:2000']]);
        abort_unless($event->activeTeams()->whereKey($team->id)->exists(), 404);

        $event->teamNotes()->create(['team_id' => $team->id, 'user_id' => $user->id, 'body' => $data['body']]);
        $this->toast(__('Note saved.'));

        return back();
    }

    public function destroyNote(TeamNote $note): RedirectResponse
    {
        Gate::authorize('delete', $note);

        $note->delete();
        $this->toast(__('Note deleted.'));

        return back();
    }
}
