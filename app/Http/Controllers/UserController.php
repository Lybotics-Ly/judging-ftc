<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Http\Controllers\Concerns\ListsRecords;
use App\Http\Requests\UserRequest;
use App\Models\Event;
use App\Models\User;
use App\Services\EventService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    use ListsRecords;

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        $search = $request->string('search')->trim()->toString();
        $role = $request->enum('role', UserRole::class);

        $query = User::query()
            ->withCount(['events', 'awards'])
            ->when($role !== null, fn (Builder $query) => $query->where('role', $role))
            ->when($search !== '', fn (Builder $query) => $query->whereAny(['name', 'email'], 'like', "%{$search}%"));

        $sorting = $this->sort($query, $request, ['name', 'email', 'role', 'created_at'], 'created_at', 'desc');

        return Inertia::render('users/index', [
            'users' => $query->paginate(self::PER_PAGE)->withQueryString()->through(fn (User $person): array => [
                ...$person->only(['id', 'name', 'email', 'role', 'events_count', 'awards_count']),
                'role_label' => $person->role->label(),
                'can_update' => $user->can('update', $person),
            ]),
            'filters' => ['search' => $search, 'role' => $role?->value, ...$sorting],
            'roles' => $this->roleOptions(UserRole::cases()),
            'events' => $user->accessibleEvents()->has('awards')->orderByDesc('event_date')->get()->map(fn (Event $event): array => $event->only(['id', 'name'])),
        ]);
    }

    public function create(#[CurrentUser] User $user): Response
    {
        return Inertia::render('users/edit', ['person' => null, 'roles' => $this->roleOptions($user->role->assignableRoles())]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        User::query()->create($request->attributesToSave());
        $this->toast(__('User created.'));

        return to_route('users.index');
    }

    public function edit(User $person, #[CurrentUser] User $user): Response
    {
        Gate::authorize('update', $person);

        return Inertia::render('users/edit', [
            'person' => [
                ...$person->only(['id', 'name', 'email', 'role']),
                'scores_count' => $person->scores()->count(),
                'is_self' => $user->is($person),
            ],
            'roles' => $this->roleOptions($user->role->assignableRoles()),
        ]);
    }

    public function update(UserRequest $request, User $person): RedirectResponse
    {
        Gate::authorize('update', $person);

        $person->update($request->attributesToSave());
        $this->toast(__('User saved.'));

        return to_route('users.index');
    }

    public function destroy(User $person): RedirectResponse
    {
        Gate::authorize('delete', $person);

        $person->delete();
        $this->toast(__('User deleted.'));

        return to_route('users.index');
    }

    public function assignAwards(Request $request, #[CurrentUser] User $user, EventService $eventService): RedirectResponse
    {
        /** @var array{user_ids: list<int>, event_id?: int|null} $data */
        $data = $request->validate([
            'user_ids' => ['required', 'array', 'list', 'min:1'],
            'user_ids.*' => ['integer', Rule::exists('users', 'id')->where('role', UserRole::Judge->value)],
            'event_id' => ['nullable', 'integer', Rule::in($user->accessibleEvents()->pluck('id'))],
        ]);

        $events = $user->accessibleEvents()
            ->has('awards')
            ->when(isset($data['event_id']), fn (Builder $query) => $query->whereKey($data['event_id'] ?? null))
            ->get();

        $added = $eventService->assignJudgesToAllAwards($events, $data['user_ids']);
        $this->toast(trans_choice('Added :count new award assignment.|Added :count new award assignments.', $added));

        return back();
    }

    /**
     * @param  list<UserRole>  $roles
     * @return list<array{value: string, label: string}>
     */
    private function roleOptions(array $roles): array
    {
        return array_map(fn (UserRole $role): array => ['value' => $role->value, 'label' => $role->label()], $roles);
    }
}
