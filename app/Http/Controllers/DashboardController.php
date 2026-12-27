<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(#[CurrentUser] User $user): Response|RedirectResponse
    {
        if ($user->isJudge()) {
            return to_route('scoring.index');
        }

        if ($user->isAssistant()) {
            return to_route('queue.index');
        }

        $events = $user->accessibleEvents()
            ->withCount(['teams', 'awards', 'judges', 'awards as finalized_awards_count' => fn (Builder $awards) => $awards->where('is_finalized', true)])
            ->orderByDesc('event_date')
            ->limit(12)
            ->get();

        $deliberable = $user->deliberableEvents()->pluck('id');

        return Inertia::render('dashboard', [
            'events' => $events->map(fn (Event $event): array => [
                ...$event->only(['id', 'name', 'location', 'status', 'is_active', 'teams_count', 'awards_count', 'judges_count', 'finalized_awards_count']),
                'date' => $event->event_date->translatedFormat('j M Y'),
                'status_label' => $event->status->label(),
                'can_deliberate' => $deliberable->contains($event->id),
            ]),
            'hasMoreEvents' => $user->accessibleEvents()->count() > $events->count(),
            'canCreateEvents' => $user->can('create', Event::class),
        ]);
    }
}
