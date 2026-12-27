<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-type SubmittedSheet array{award_id: int, team_id: int, submit: bool, scores: array<int, int|null>, known: array<int, list<int|null>>}
 */
class SyncScoresRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'judge_id' => ['required', 'integer'],
            'sheets' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'sheets.*.award_id' => ['required', 'integer'],
            'sheets.*.team_id' => ['required', 'integer'],
            'sheets.*.submit' => ['required', 'boolean'],
            'sheets.*.scores' => ['required', 'array'],
            'sheets.*.scores.*' => ['nullable', 'integer', 'min:0'],
            'sheets.*.known' => ['present', 'array'],
            'sheets.*.known.*' => ['array', 'list'],
            'sheets.*.known.*.*' => ['nullable', 'integer'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'sheets.*.scores.*.integer' => __('Scores must be whole numbers.'),
            'sheets.*.scores.*.min' => __('Scores cannot be negative.'),
        ];
    }

    /** @return list<SubmittedSheet> */
    public function sheets(): array
    {
        /** @var list<array{award_id: int|string, team_id: int|string, submit: bool|int|string, scores: array<int, int|string|null>, known: array<int, list<int|string|null>>}> $sheets */
        $sheets = $this->validated('sheets');
        $toScore = fn (int|string|null $score): ?int => $score === null ? null : (int) $score;

        return array_map(fn (array $sheet): array => [
            'award_id' => (int) $sheet['award_id'],
            'team_id' => (int) $sheet['team_id'],
            'submit' => (bool) $sheet['submit'],
            'scores' => array_map($toScore, $sheet['scores']),
            'known' => array_map(fn (array $scores): array => array_map($toScore, $scores), $sheet['known']),
        ], $sheets);
    }
}
