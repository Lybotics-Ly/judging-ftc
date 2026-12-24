<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ListsRecords;
use App\Http\Requests\AwardTemplateRequest;
use App\Models\AwardTemplate;
use App\Models\CriterionTemplate;
use App\Models\User;
use App\Services\AwardTemplateService;
use App\Support\Translations;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AwardTemplateController extends Controller
{
    use ListsRecords;

    public function __construct(private readonly AwardTemplateService $templates) {}

    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $query = AwardTemplate::query()
            ->withCount(['criteriaTemplates', 'awards'])
            ->when($search !== '', fn (Builder $query) => $query->where(
                fn (Builder $match) => $match->whereAny(['name', 'code'], 'like', "%{$search}%")->orWhereIn('name', Translations::matching($search)),
            ));

        $sorting = $this->sort($query, $request, ['name', 'code', 'display_order'], 'display_order');

        return Inertia::render('award-templates/index', [
            'templates' => $query->paginate(self::PER_PAGE)->withQueryString()->through(
                fn (AwardTemplate $template): array => $template->only(['id', 'name', 'code', 'criteria_templates_count', 'awards_count', 'is_ranked', 'is_hierarchical', 'is_active']),
            ),
            'filters' => ['search' => $search, ...$sorting],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('award-templates/edit', ['template' => null]);
    }

    public function store(AwardTemplateRequest $request): RedirectResponse
    {
        $this->templates->create($request->attributesToSave(), $request->criteria());
        $this->toast(__('Template created.'));

        return to_route('award-templates.index');
    }

    public function edit(AwardTemplate $awardTemplate): Response
    {
        return Inertia::render('award-templates/edit', [
            'template' => [
                ...$awardTemplate->only(['id', 'name', 'code', 'description', 'judging_guidelines', 'is_ranked', 'is_hierarchical', 'is_active', 'display_order']),
                'linked_awards' => $awardTemplate->awards()->where('is_finalized', false)->whereHas('event')->count(),
                'criteria' => $awardTemplate->criteriaTemplates->map(fn (CriterionTemplate $criterion): array => [
                    ...$criterion->only(['id', 'name', 'description', 'max_score']),
                    'weight' => (float) $criterion->weight,
                ]),
            ],
        ]);
    }

    public function update(AwardTemplateRequest $request, AwardTemplate $awardTemplate, #[CurrentUser] User $user): RedirectResponse
    {
        $result = $this->templates->update($awardTemplate, $request->attributesToSave(), $request->criteria(), $user, $request->boolean('confirm_reset'));

        $this->toast(match (true) {
            $result['reset'] => trans_choice('Template saved. :count award updated and its scores reset.|Template saved. :count awards updated and their scores reset.', $result['synced']),
            $result['synced'] > 0 => trans_choice('Template saved and :count award updated. No scores were changed.|Template saved and :count awards updated. No scores were changed.', $result['synced']),
            default => __('Template saved.'),
        }, $result['reset'] ? 'warning' : 'success');

        return to_route('award-templates.edit', $awardTemplate);
    }

    public function destroy(AwardTemplate $awardTemplate): RedirectResponse
    {
        $awardTemplate->delete();
        $this->toast(__('Template deleted. Awards already created from it are kept.'));

        return to_route('award-templates.index');
    }
}
