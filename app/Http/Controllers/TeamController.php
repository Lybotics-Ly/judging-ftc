<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ListsRecords;
use App\Http\Requests\TeamRequest;
use App\Models\Event;
use App\Models\Team;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    use ListsRecords;

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        $search = $request->string('search')->trim()->toString();
        $event = $request->integer('event') ?: null;
        $experience = in_array($request->string('experience')->toString(), ['rookie', 'veteran'], true)
            ? $request->string('experience')->toString()
            : null;

        $query = Team::query()
            ->with(['events' => fn ($events) => $events->orderBy('name')])
            ->when(! $user->isSuperAdmin(), fn (Builder $query) => $query->whereHas('events', fn (Builder $events) => $events->whereIn('events.id', $user->accessibleEvents()->select('id'))))
            ->when($event !== null, fn (Builder $query) => $query->whereRelation('events', 'events.id', $event))
            ->when($experience !== null, fn (Builder $query) => $query->where('is_rookie', $experience === 'rookie'))
            ->when($search !== '', fn (Builder $query) => $query->whereAny(['team_number', 'team_name', 'school_organization', 'city'], 'like', "%{$search}%"));

        $sorting = $this->sort($query, $request, ['team_number', 'team_name', 'city'], 'team_number');

        return Inertia::render('teams/index', [
            'teams' => $query->paginate(self::PER_PAGE)->withQueryString()->through(fn (Team $team): array => [
                ...$team->only(['id', 'team_number', 'team_name', 'school_organization', 'is_rookie']),
                'location' => implode(', ', array_filter([$team->city, $team->state_province, $team->country])),
                'events' => $team->events->map(fn (Event $event): array => $event->only(['id', 'name'])),
            ]),
            'filters' => ['search' => $search, 'event' => $event, 'experience' => $experience, ...$sorting],
            'events' => $this->eventOptions($user),
        ]);
    }

    public function create(#[CurrentUser] User $user): Response
    {
        Gate::authorize('create', Team::class);

        return Inertia::render('teams/edit', ['team' => null, 'events' => $this->eventOptions($user), 'canDelete' => false]);
    }

    public function store(TeamRequest $request, #[CurrentUser] User $user): RedirectResponse
    {
        Gate::authorize('create', Team::class);

        DB::transaction(function () use ($request, $user): void {
            $team = Team::query()->create($request->safe()->except('event_ids'));
            $this->syncEvents($team, $user, $request->eventIds());
        });

        $this->toast(__('Team created.'));

        return to_route('teams.index');
    }

    public function edit(Team $team, #[CurrentUser] User $user): Response
    {
        Gate::authorize('update', $team);

        return Inertia::render('teams/edit', [
            'team' => [
                ...$team->only(['id', 'team_number', 'team_name', 'school_organization', 'city', 'state_province', 'country', 'is_rookie']),
                'event_ids' => $team->events()->whereIn('events.id', $user->accessibleEvents()->select('id'))->pluck('events.id'),
            ],
            'events' => $this->eventOptions($user),
            'canDelete' => $user->can('delete', $team),
        ]);
    }

    public function update(TeamRequest $request, Team $team, #[CurrentUser] User $user): RedirectResponse
    {
        Gate::authorize('update', $team);

        DB::transaction(function () use ($request, $team, $user): void {
            $team->update($request->safe()->except('event_ids'));
            $this->syncEvents($team, $user, $request->eventIds());
        });

        $this->toast(__('Team saved.'));

        return to_route('teams.index');
    }

    public function destroy(Team $team): RedirectResponse
    {
        Gate::authorize('delete', $team);

        $team->delete();
        $this->toast(__('Team deleted.'));

        return to_route('teams.index');
    }

    /** @return list<array<string, mixed>> */
    private function eventOptions(User $user): array
    {
        return array_values($user->accessibleEvents()->orderByDesc('event_date')->get()->map(fn (Event $event): array => $event->only(['id', 'name']))->all());
    }

    /**
     * Change only the events the user can access, so other events keep the team.
     *
     * @param  list<int>  $eventIds
     */
    private function syncEvents(Team $team, User $user, array $eventIds): void
    {
        $team->events()->detach($user->accessibleEvents()->whereKeyNot($eventIds)->pluck('id'));
        $team->events()->syncWithoutDetaching($eventIds);
    }
}
