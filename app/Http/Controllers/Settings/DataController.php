<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\DataResetService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class DataController extends Controller
{
    public function __construct(private readonly DataResetService $data) {}

    public function edit(): Response
    {
        return Inertia::render('settings/data', ['counts' => $this->data->counts()]);
    }

    public function destroy(Request $request, #[CurrentUser] User $user): RedirectResponse
    {
        $request->validate([
            'confirmation' => ['required', 'in:RESET'],
            'password' => ['required', 'current_password'],
        ], ['confirmation.in' => __('Type RESET in capital letters.')]);

        $counts = $this->data->counts();
        $this->data->reset();
        Log::warning('All judging data was reset.', ['user_id' => $user->id, ...$counts]);
        $this->toast(__('All data was reset.'));

        return to_route('dashboard');
    }
}
