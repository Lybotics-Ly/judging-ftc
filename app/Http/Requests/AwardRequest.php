<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AwardRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'is_ranked' => ['required', 'boolean'],
            'is_hierarchical' => ['required', 'boolean'],
            'is_locked' => ['required', 'boolean'],
            'is_finalized' => ['required', 'boolean', $this->boolean('is_locked') ? 'boolean' : 'declined'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['is_finalized.declined' => __('Lock the award before finalizing it.')];
    }
}
