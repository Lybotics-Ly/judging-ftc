<?php

namespace App\Http\Controllers;

use App\Enums\EventStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Concerns\ListsRecords;
use App\Http\Requests\EventRequest;
use App\Models\Award;
use App\Models\AwardTemplate;
use App\Models\Event;
use App\Models\User;
use App\Services\EventService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    use ListsRecords;

    public function __construct(private readonly EventService $eventService) {}

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->enum('status', EventStatus::class);
        $trashed = $user->isSuperAdmin() && $request->boolean('trashed');

        $query = $user->accessibleEvents()
            ->withCount(['teams', 'awards', 'judges'])
            ->when($trashed, fn (Builder $query) => $query->onlyTrashed())
            ->when($status !== null, fn (Builder $query) => $query->where('status', $status))
            ->when($search !== '', fn (Builder $query) => $query->whereAny(['name', 'code', 'location'], 'like', "%{$search}%"));

        $sorting = $this->sort($query, $request, ['name', 'code', 'event_date', 'teams_count'], 'event_date', 'desc');

        return Inertia::render('events/index', [
            'events' => $query->paginate(self::PER_PAGE)->withQueryString()->through(fn (Event $event): array => [
                ...$event->only(['id', 'name', 'code', 'description', 'location', 'status', 'is_active', 'teams_count', 'awards_count', 'judges_count']),
                'date' => $event->event_date->translatedFormat('j M Y'),
                'status_label' => $event->status->label(),
                'is_trashed' => $event->trashed(),
            ]),
            'filters' => ['search' => $search, 'status' => $status?->value, 'trashed' => $trashed, ...$sorting],
            'statuses' => EventStatus::options(),
            'canManage' => $user->isSuperAdmin(),
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('create', Event::class);

        return Inertia::render('events/edit', ['event' => null, 'statuses' => EventStatus::options()]);
    }

    public function store(EventRequest $request): RedirectResponse
    {
        Gate::authorize('create', Event::class);

        $event = Event::query()->create($request->validated());
        $this->toast(__('Event created. Add its awards and judges next.'));

        return to_route('events.edit', $event);
    }

    public function edit(Event $event, #[CurrentUser] User $user): Response
    {
        Gate::authorize('update', $event);

        return Inertia::render('events/edit', [
            'event' => [
                ...$event->only(['id', 'name', 'code', 'description', 'location', 'status', 'is_active']),
                'event_date' => $event->event_date->format('Y-m-d'),
                'teams_count' => $event->teams()->count(),
            ],
            'statuses' => EventStatus::options(),
            'awards' => $event->awards()->withCount(['criteria', 'judges'])->orderBy('name')->get()->map(fn (Award $award): array => [
                ...$award->only(['id', 'name', 'criteria_count', 'judges_count', 'is_locked', 'is_finalized']),
                'status' => $award->statusLabel(),
                'is_chosen_from_other_awards' => $award->isChosenFromOtherAwards(),
            ]),
            'templates' => $this->eventService->unusedTemplates($event)->get()->map(fn (AwardTemplate $template): array => $template->only(['id', 'name', 'description'])),
            'people' => $event->users()->orderBy('name')->get()->map(fn (User $person): array => [
                ...$person->only(['id', 'name', 'email', 'role']),
                'role_label' => $person->role->label(),
                'can_score' => $person->pivot->can_score,
                'can_deliberate' => $person->pivot->can_deliberate,
            ]),
            'candidates' => User::query()
                ->where('role', '!=', UserRole::SuperAdmin)
                ->whereDoesntHave('events', fn (Builder $events) => $events->whereKey($event->id))
                ->orderBy('name')
                ->get()
                ->map(fn (User $person): array => [...$person->only(['id', 'name', 'role']), 'role_label' => $person->role->label()]),
            'can' => [
                'delete' => $user->can('delete', $event),
                'deliberate' => $user->can('deliberate', $event),
            ],
        ]);
    }

    public function update(EventRequest $request, Event $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        $event->update($request->validated());
        $this->toast(__('Event saved.'));

        return back();
    }

    public function destroy(Event $event): RedirectResponse
    {
        Gate::authorize('delete', $event);

        $event->delete();
        $this->toast(__('Event moved to deleted events.'));

        return to_route('events.index');
    }

    public function restore(Event $event): RedirectResponse
    {
        Gate::authorize('restore', $event);

        $event->restore();
        $this->toast(__('Event restored.'));

        return back();
    }

    public function forceDestroy(Event $event): RedirectResponse
    {
        Gate::authorize('forceDelete', $event);
        abort_unless($event->trashed(), 409);

        $event->forceDelete();
        $this->toast(__('Event permanently deleted.'));

        return back();
    }

    public function initializeAwards(Request $request, Event $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        /** @var array{template_ids: list<int>} $data */
        $data = $request->validate([
            'template_ids' => ['required', 'array', 'list', 'min:1'],
            'template_ids.*' => ['integer', 'exists:award_templates,id'],
        ]);

        $count = $this->eventService->initializeEvent($event, $data['template_ids']);
        $this->toast(trans_choice('Added :count award to this event.|Added :count awards to this event.', $count));

        return back();
    }
}
