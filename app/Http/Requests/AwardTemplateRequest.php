<?php

namespace App\Http\Requests;

use App\Enums\FtcAwardType;
use App\Models\AwardTemplate;
use App\Services\AwardTemplateService;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * @phpstan-import-type CriterionRow from AwardTemplateService
 */
class AwardTemplateRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:255', Rule::unique(AwardTemplate::class)->ignore($this->route('award_template'))],
            'description' => ['nullable', 'string', 'max:5000'],
            'judging_guidelines' => ['nullable', 'string', 'max:10000'],
            'is_ranked' => ['required', 'boolean'],
            'is_hierarchical' => ['required', 'boolean'],
            'is_active' => ['required', 'boolean'],
            'display_order' => ['required', 'integer', 'min:0'],
            'criteria' => $this->isInspire() ? ['present', 'array', 'list'] : ['required', 'array', 'list', 'min:1'],
            'criteria.*.id' => ['nullable', 'integer', 'distinct'],
            'criteria.*.name' => ['required', 'string', 'max:255'],
            'criteria.*.description' => ['nullable', 'string', 'max:5000'],
            'criteria.*.weight' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:100'],
            'criteria.*.max_score' => ['required', 'integer', 'min:1', 'max:100'],
            'confirm_reset' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'criteria.*.name' => __('criterion name'),
            'criteria.*.weight' => __('weight'),
            'criteria.*.max_score' => __('maximum score'),
        ];
    }

    /** @return list<Closure> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty() || $this->criteria() === []) {
                return;
            }

            $total = round(array_sum(array_map(fn (array $row): float => (float) $row['weight'], $this->criteria())), 2);

            if (abs($total - 100) > 0.01) {
                $validator->errors()->add('criteria', __('Weights must add up to 100%. They add up to :total%.', ['total' => $total]));
            }
        }];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->except(['criteria', 'confirm_reset']);
    }

    private function isInspire(): bool
    {
        return FtcAwardType::guess($this->string('code')->toString(), $this->string('name')->toString()) === FtcAwardType::Inspire;
    }

    /** @return list<CriterionRow> */
    public function criteria(): array
    {
        /** @var list<CriterionRow> $criteria */
        $criteria = $this->input('criteria');

        return $criteria;
    }
}
