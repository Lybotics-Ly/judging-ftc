<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Award;
use App\Models\AwardTemplate;
use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class EventService
{
    /**
     * Create an award for every active template the event does not use yet.
     *
     * @param  list<int>|null  $templateIds
     */
    public function initializeEvent(Event $event, ?array $templateIds = null): int
    {
        return DB::transaction(function () use ($event, $templateIds): int {
            $templates = $this->unusedTemplates($event)
                ->when($templateIds !== null, fn (Builder $query) => $query->whereKey($templateIds))
                ->with('criteriaTemplates')
                ->get();

            $templates->each(fn (AwardTemplate $template) => $template->cloneForEvent($event));

            return $templates->count();
        });
    }

    /** @return Builder<AwardTemplate> */
    public function unusedTemplates(Event $event): Builder
    {
        return AwardTemplate::query()
            ->where('is_active', true)
            ->whereDoesntHave('awards', fn (Builder $awards) => $awards->where('event_id', $event->id))
            ->orderBy('display_order')
            ->orderBy('id');
    }

    public function removePerson(Event $event, User $user): void
    {
        DB::transaction(function () use ($event, $user): void {
            $user->awards()->detach($event->awards()->pluck('id'));
            $event->users()->detach($user->id);
        });
    }

    /**
     * Assign judges to every award of the given events, adding them to the event as scoring judges first.
     *
     * @param  Collection<int, Event>  $events
     * @param  list<int>  $userIds
     */
    public function assignJudgesToAllAwards(Collection $events, array $userIds): int
    {
        $judgeIds = User::query()->where('role', UserRole::Judge)->whereKey($userIds)->pluck('id')->all();

        return DB::transaction(fn (): int => (int) $events->sum(function (Event $event) use ($judgeIds): int {
            $event->users()->syncWithoutDetaching(array_fill_keys($judgeIds, ['can_score' => true]));

            return (int) $event->awards()->get()->reject(fn (Award $award): bool => $award->isChosenFromOtherAwards())->sum(
                fn (Award $award): int => count($award->judges()->syncWithoutDetaching($judgeIds)['attached']),
            );
        }));
    }
}
