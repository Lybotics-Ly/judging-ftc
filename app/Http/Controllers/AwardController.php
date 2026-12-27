<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ListsRecords;
use App\Http\Requests\AwardRequest;
use App\Models\Award;
use App\Models\AwardTemplate;
use App\Models\Criterion;
use App\Models\Event;
use App\Models\User;
use App\Support\Translations;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AwardController extends Controller
{
    use ListsRecords;

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        $search = $request->string('search')->trim()->toString();
        $event = $request->integer('event') ?: null;
        $template = $request->integer('template') ?: null;
        $status = in_array($request->string('status')->toString(), ['open', 'locked', 'finalized'], true)
            ? $request->string('status')->toString()
            : null;

        $query = Award::query()
            ->whereIn('event_id', $user->accessibleEvents()->select('id'))
            ->with('event')
            ->withCount(['criteria', 'judges'])
            ->when($event !== null, fn (Builder $query) => $query->where('event_id', $event))
            ->when($template !== null, fn (Builder $query) => $query->where('award_template_id', $template))
            ->when($status === 'open', fn (Builder $query) => $query->where('is_locked', false)->where('is_finalized', false))
            ->when($status === 'locked', fn (Builder $query) => $query->where('is_locked', true)->where('is_finalized', false))
            ->when($status === 'finalized', fn (Builder $query) => $query->where('is_finalized', true))
            ->when($search !== '', fn (Builder $query) => $query->where(
                fn (Builder $match) => $match->whereAny(['name', 'code'], 'like', "%{$search}%")->orWhereIn('name', Translations::matching($search)),
            ));

        $sorting = $this->sort($query, $request, ['name', 'created_at', 'criteria_count', 'judges_count'], 'created_at', 'desc');

        return Inertia::render('awards/index', [
            'awards' => $query->paginate(self::PER_PAGE)->withQueryString()->through(fn (Award $award): array => [
                ...$award->only(['id', 'name', 'code', 'criteria_count', 'judges_count', 'is_ranked', 'is_hierarchical', 'is_locked', 'is_finalized']),
                'status' => $award->statusLabel(),
                'event' => $award->event?->only(['id', 'name', 'code']),
            ]),
            'filters' => ['search' => $search, 'event' => $event, 'template' => $template, 'status' => $status, ...$sorting],
            'events' => $this->eventOptions($user),
            'templates' => $this->templateOptions(),
        ]);
    }

    public function create(#[CurrentUser] User $user): Response
    {
        return Inertia::render('awards/create', [
            'events' => $this->eventOptions($user),
            'templates' => $this->templateOptions(),
        ]);
    }

    public function store(Request $request, #[CurrentUser] User $user): RedirectResponse
    {
        /** @var array{event_id: int, award_template_id: int, name?: string|null} $data */
        $data = $request->validate([
            'event_id' => ['required', 'integer', Rule::in($user->accessibleEvents()->pluck('id'))],
            'award_template_id' => ['required', 'integer', 'exists:award_templates,id'],
            'name' => ['nullable', 'string', 'max:255'],
        ]);

        $event = Event::query()->findOrFail($data['event_id']);
        Gate::authorize('update', $event);

        $award = DB::transaction(fn (): Award => AwardTemplate::query()
            ->findOrFail($data['award_template_id'])
            ->cloneForEvent($event, array_filter(['name' => $data['name'] ?? null])));

        $this->toast(__('Award created. Assign its judges next.'));

        return to_route('awards.edit', $award);
    }

    public function edit(Award $award, #[CurrentUser] User $user): Response
    {
        Gate::authorize('update', $award);
        $event = $award->event()->firstOrFail();

        return Inertia::render('awards/edit', [
            'award' => [
                ...$award->only(['id', 'name', 'code', 'description', 'is_ranked', 'is_hierarchical', 'is_locked', 'is_finalized']),
                'is_chosen_from_other_awards' => $award->isChosenFromOtherAwards(),
                'event' => $event->only(['id', 'name']),
                'template' => $award->awardTemplate?->only(['id', 'name']),
                'judge_ids' => $award->judges()->pluck('users.id'),
                'criteria' => $award->activeCriteria()->get()->map(fn (Criterion $criterion): array => $criterion->only(['id', 'name', 'description', 'weight', 'max_score'])),
            ],
            'judges' => $event->judges()->orderBy('name')->get()->map(fn (User $judge): array => $judge->only(['id', 'name', 'email'])),
            'can' => [
                'delete' => $user->can('delete', $award),
                'deliberate' => $user->can('deliberate', $award),
            ],
        ]);
    }

    public function update(AwardRequest $request, Award $award): RedirectResponse
    {
        Gate::authorize('update', $award);

        $award->fill($request->validated());

        if ($award->isDirty(['is_locked', 'is_finalized'])) {
            Gate::authorize('deliberate', $award);
        }

        $award->save();
        $this->toast(__('Award saved.'));

        return back();
    }

    public function destroy(Award $award): RedirectResponse
    {
        Gate::authorize('delete', $award);

        $award->delete();
        $this->toast(__('Award deleted.'));

        return to_route('awards.index');
    }

    /** @return list<array<string, mixed>> */
    private function eventOptions(User $user): array
    {
        return array_values($user->accessibleEvents()->orderByDesc('event_date')->get()->map(fn (Event $event): array => $event->only(['id', 'name']))->all());
    }

    /** @return list<array<string, mixed>> */
    private function templateOptions(): array
    {
        return array_values(AwardTemplate::query()->orderBy('display_order')->get()->map(fn (AwardTemplate $template): array => $template->only(['id', 'name']))->all());
    }
}
