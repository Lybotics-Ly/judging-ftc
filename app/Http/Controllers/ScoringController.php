<?php

namespace App\Http\Controllers;

use App\Http\Requests\SyncScoresRequest;
use App\Models\User;
use App\Services\ScoreSheetService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class ScoringController extends Controller
{
    public function __construct(private readonly ScoreSheetService $scoreSheets) {}

    /**
     * Send everything the judge can score at once, so the page keeps working without a connection.
     */
    public function index(#[CurrentUser] User $judge): Response
    {
        $generatedAt = now()->getTimestampMs();
        $events = $this->scoreSheets->eventsFor($judge);

        return Inertia::render('scoring/index', [
            'generated_at' => $generatedAt,
            'events' => $this->scoreSheets->describe($events),
            'scores' => $this->scoreSheets->scoresFor($judge, $events),
            'notices' => $this->scoreSheets->noticesFor($judge, $events),
        ]);
    }

    public function store(SyncScoresRequest $request, #[CurrentUser] User $judge): JsonResponse
    {
        abort_if($request->integer('judge_id') !== $judge->id, 409, __('These scores belong to another judge.'));

        $results = array_map(
            fn (array $sheet): array => $this->scoreSheets->sync($judge, $sheet),
            $request->sheets(),
        );

        return response()->json(['results' => $results, 'synced_at' => now()->getTimestampMs()]);
    }
}
