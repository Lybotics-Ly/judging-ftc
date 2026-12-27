<?php

namespace App\Http\Controllers;

use App\Models\Award;
use App\Models\Event;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class JudgeAssignmentController extends Controller
{
    public function edit(Event $event): Response
    {
        Gate::authorize('update', $event);

        return Inertia::render('events/assignments', [
            'event' => $event->only(['id', 'name']),
            'judges' => $event->judges()->orderBy('name')->get()->map(fn (User $judge): array => $judge->only(['id', 'name'])),
            'awards' => $event->awards()->with('judges')->orderBy('name')->get()
                ->reject(fn (Award $award): bool => $award->isChosenFromOtherAwards())
                ->map(fn (Award $award): array => [
                    ...$award->only(['id', 'name', 'code']),
                    'judge_ids' => $award->judges->modelKeys(),
                ])
                ->values(),
        ]);
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        /** @var array{award_ids: list<int>, judge_ids: list<int>, assigned: bool} $data */
        $data = $request->validate([
            'award_ids' => ['required', 'array', 'list', 'min:1'],
            'award_ids.*' => ['integer', Rule::exists('awards', 'id')->where('event_id', $event->id)],
            'judge_ids' => ['required', 'array', 'list', 'min:1'],
            'judge_ids.*' => ['integer', Rule::in($event->judges()->pluck('users.id'))],
            'assigned' => ['required', 'boolean'],
        ]);

        DB::transaction(fn () => $event->awards()->findMany($data['award_ids'])->each(
            fn (Award $award) => $data['assigned']
                ? $award->judges()->syncWithoutDetaching($data['judge_ids'])
                : $award->judges()->detach($data['judge_ids']),
        ));

        return back();
    }
}
