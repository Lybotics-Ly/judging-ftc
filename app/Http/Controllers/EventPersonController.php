<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Event;
use App\Models\User;
use App\Services\EventService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class EventPersonController extends Controller
{
    public function store(Request $request, Event $event, #[CurrentUser] User $user): RedirectResponse
    {
        Gate::authorize('update', $event);

        /** @var array{user_ids: list<int>} $data */
        $data = $request->validate([
            'user_ids' => ['required', 'array', 'list', 'min:1'],
            'user_ids.*' => ['integer', Rule::exists('users', 'id')->whereNot('role', UserRole::SuperAdmin->value)],
        ]);

        $grantsDeliberation = $user->can('deliberate', $event);

        $event->users()->syncWithoutDetaching(
            User::query()->findMany($data['user_ids'])
                ->reject(fn (User $person): bool => $event->users()->whereKey($person->id)->exists())
                ->mapWithKeys(fn (User $person): array => [$person->id => [
                    'can_score' => $person->isJudge(),
                    'can_deliberate' => $person->isAdmin() && $grantsDeliberation,
                ]])
                ->all(),
        );

        $this->toast(__('People added to this event.'));

        return back();
    }

    public function update(Request $request, Event $event, User $person): RedirectResponse
    {
        Gate::authorize('update', $event);

        abort_if($person->isAssistant(), 422);

        $data = $request->validate($person->isJudge()
            ? ['can_score' => ['required', 'boolean']]
            : ['can_deliberate' => ['required', 'boolean']]);

        if (array_key_exists('can_deliberate', $data)) {
            Gate::authorize('deliberate', $event);
        }

        $event->users()->updateExistingPivot($event->users()->findOrFail($person->id)->id, $data);
        $this->toast(__('Access updated for :name.', ['name' => $person->name]));

        return back();
    }

    public function destroy(Event $event, User $person, EventService $eventService): RedirectResponse
    {
        Gate::authorize('update', $event);

        $eventService->removePerson($event, $person);
        $this->toast(__(':name removed from this event.', ['name' => $person->name]));

        return back();
    }
}
