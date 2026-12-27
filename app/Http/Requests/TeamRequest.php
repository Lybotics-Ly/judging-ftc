<?php

namespace App\Http\Requests;

use App\Models\Team;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeamRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        return [
            'event_ids' => ['required', 'array', 'list', 'min:1'],
            'event_ids.*' => ['integer', Rule::in($user->accessibleEvents()->pluck('id'))],
            'team_number' => [
                'required', 'integer', 'min:1', 'max:99999',
                Rule::unique(Team::class)->ignore($this->route('team')),
            ],
            'team_name' => ['required', 'string', 'max:255'],
            'school_organization' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'state_province' => ['nullable', 'string', 'max:255'],
            'country' => ['nullable', 'string', 'max:255'],
            'is_rookie' => ['required', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'event_ids.required' => __('Select at least one event.'),
            'event_ids.*.in' => __('One of the selected events is no longer available.'),
        ];
    }

    /** @return list<int> */
    public function eventIds(): array
    {
        /** @var list<int|string> $ids */
        $ids = $this->validated('event_ids');

        return array_map(intval(...), $ids);
    }
}
