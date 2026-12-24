<?php

namespace App\Http\Requests;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRequest extends FormRequest
{
    use PasswordValidationRules, ProfileValidationRules;

    protected function prepareForValidation(): void
    {
        $this->merge(['email' => $this->string('email')->lower()->toString()]);
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        $person = $this->route('person');
        $person = $person instanceof User ? $person : null;

        return [
            ...$this->profileRules($person?->id),
            'role' => [
                'required',
                Rule::in($user->is($person) ? [$user->role] : $user->role->assignableRoles()),
            ],
            'password' => $person !== null && ! $this->filled('password') ? ['nullable'] : $this->passwordRules(),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['role.in' => __('You cannot give this role.')];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return array_filter($this->safe()->only(['name', 'email', 'role', 'password']), fn (mixed $value): bool => $value !== null);
    }
}
