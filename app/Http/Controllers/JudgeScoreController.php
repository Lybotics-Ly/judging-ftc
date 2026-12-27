<?php

namespace App\Http\Controllers;

use App\Exceptions\ScoreConflictException;
use App\Models\Award;
use App\Models\Team;
use App\Models\User;
use App\Services\ScoreSheetService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class JudgeScoreController extends Controller
{
    public function __construct(private readonly ScoreSheetService $scoreSheets) {}

    public function update(Request $request, Award $award, Team $team, User $judge, #[CurrentUser] User $admin): RedirectResponse
    {
        /** @var array{scores: array<int, int|string>, known: array<int, int|string>} $data */
        $data = $request->validate([
            'scores' => ['required', 'array'],
            'scores.*' => ['required', 'integer', 'min:0'],
            'known' => ['required', 'array'],
            'known.*' => ['required', 'integer'],
        ]);

        try {
            $this->scoreSheets->edit(
                $admin,
                $award,
                $team,
                $judge,
                array_map(intval(...), $data['scores']),
                array_map(fn (int|string $score): array => [(int) $score], $data['known']),
            );
        } catch (ScoreConflictException $conflict) {
            throw ValidationException::withMessages(['scores' => $conflict->getMessage()]);
        }

        $this->toast(__('Scores changed. The change is in the history.'));

        return back();
    }

    public function sendBack(Request $request, Award $award, Team $team, User $judge, #[CurrentUser] User $admin): RedirectResponse
    {
        /** @var array{note?: string|null} $data */
        $data = $request->validate(['note' => ['nullable', 'string', 'max:1000']]);

        $this->scoreSheets->sendBack($admin, $award, $team, $judge, $data['note'] ?? null);
        $this->toast(__('Sent back to :name to score again.', ['name' => $judge->name]));

        return back();
    }
}
