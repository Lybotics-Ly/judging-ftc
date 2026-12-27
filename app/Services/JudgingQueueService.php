<?php

namespace App\Services;

use App\Enums\QueueStatus;
use App\Models\Event;
use App\Models\QueueEntry;
use App\Models\Team;
use App\Models\TeamNote;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class JudgingQueueService
{
    public const int MAX_ROOMS = 30;

    /** @return array<string, mixed> */
    public function describe(Event $event, User $user): array
    {
        $entries = $event->queueEntries()->get()->keyBy('team_id');
        $notes = $event->teamNotes()->with('author')->latest('id')->get()->groupBy('team_id');

        return [
            'event_id' => $event->id,
            'rooms' => $event->judging_rooms,
            'teams' => $event->activeTeams()->get()
                ->sortBy(fn (Team $team): array => [$entries->get($team->id)->position ?? PHP_INT_MAX, $team->team_number])
                ->values()
                ->map(function (Team $team) use ($entries, $notes, $user): array {
                    $entry = $entries->get($team->id);

                    return [
                        ...$team->only(['id', 'team_number', 'team_name', 'is_rookie']),
                        'status' => $entry->status ?? QueueStatus::Waiting,
                        'room' => $entry?->room,
                        'entered_at' => $entry?->entered_at?->toIso8601String(),
                        'finished_at' => $entry?->finished_at?->toIso8601String(),
                        'notes' => array_values(($notes->get($team->id) ?? collect())->map(fn (TeamNote $note): array => [
                            'id' => $note->id,
                            'body' => $note->body,
                            'author' => $note->author?->name,
                            'at' => $note->created_at->toIso8601String(),
                            'can_delete' => $user->can('delete', $note),
                        ])->all()),
                    ];
                })->all(),
        ];
    }

    public function setRooms(Event $event, int $rooms): void
    {
        DB::transaction(function () use ($event, $rooms): void {
            $event = $this->lock($event);

            if ($this->entries($event)->where('status', QueueStatus::InRoom)->where('room', '>', $rooms)->exists()) {
                $this->fail(__('A team is still in the last room. Finish it before you remove the room.'));
            }

            $event->update(['judging_rooms' => $rooms]);
        });
    }

    /**
     * Refuses steps that no longer fit, because several people can run the queue at the same time.
     */
    public function move(Event $event, Team $team, QueueStatus $status, ?int $room): void
    {
        DB::transaction(function () use ($event, $team, $status, $room): void {
            $event = $this->lock($event);
            $entry = $this->entry($event, $team);

            if (! in_array($entry->status, $status->reachableFrom(), true)) {
                $this->fail(__('Someone else already moved team #:number. The queue is up to date now.', ['number' => $team->team_number]));
            }

            if ($status === QueueStatus::InRoom) {
                $this->requireFreeRoom($event, $room);
            }

            $entry->update(match ($status) {
                QueueStatus::InRoom => ['status' => $status, 'room' => $room, 'entered_at' => now(), 'finished_at' => null],
                QueueStatus::Done => ['status' => $status, 'finished_at' => now()],
                QueueStatus::Absent => ['status' => $status, 'room' => null, 'entered_at' => null, 'finished_at' => null],
                QueueStatus::Waiting => [
                    'status' => $status,
                    'position' => $entry->status === QueueStatus::InRoom ? $this->firstPosition($event) : $this->lastPosition($event),
                    'room' => null,
                    'entered_at' => null,
                    'finished_at' => null,
                ],
            });
        });
    }

    /** @param 'first'|'up'|'down' $direction */
    public function reorder(Event $event, Team $team, string $direction): void
    {
        DB::transaction(function () use ($event, $team, $direction): void {
            $event = $this->lock($event);
            $entry = $this->entry($event, $team);
            $waiting = $this->entries($event)->where('status', QueueStatus::Waiting);

            if ($entry->status !== QueueStatus::Waiting) {
                $this->fail(__('Someone else already moved team #:number. The queue is up to date now.', ['number' => $team->team_number]));
            }

            if ($direction === 'first') {
                $entry->update(['position' => $this->firstPosition($event)]);

                return;
            }

            $neighbour = $direction === 'up'
                ? $waiting->where('position', '<', $entry->position)->orderByDesc('position')->first()
                : $waiting->where('position', '>', $entry->position)->orderBy('position')->first();

            if ($neighbour !== null) {
                $position = $entry->position;
                $entry->update(['position' => $neighbour->position]);
                $neighbour->update(['position' => $position]);
            }
        });
    }

    private function lock(Event $event): Event
    {
        return Event::query()->lockForUpdate()->findOrFail($event->id);
    }

    /**
     * Teams join the queue in team number order the first time anything moves, or later when they are added to the event.
     */
    private function entry(Event $event, Team $team): QueueEntry
    {
        $missing = $event->activeTeams()
            ->whereNotIn('teams.id', $event->queueEntries()->select('team_id'))
            ->orderBy('team_number')
            ->get();

        foreach ($missing as $newTeam) {
            $event->queueEntries()->create(['team_id' => $newTeam->id, 'position' => $this->lastPosition($event)]);
        }

        return $this->entries($event)->where('team_id', $team->id)->firstOrFail();
    }

    /** @return Builder<QueueEntry> */
    private function entries(Event $event): Builder
    {
        return QueueEntry::query()
            ->where('event_id', $event->id)
            ->whereIn('team_id', $event->activeTeams()->select('teams.id'));
    }

    private function requireFreeRoom(Event $event, ?int $room): void
    {
        if ($room === null || $room < 1 || $room > $event->judging_rooms) {
            $this->fail(__('This room no longer exists. The queue is up to date now.'));
        }

        if ($this->entries($event)->where('status', QueueStatus::InRoom)->where('room', $room)->exists()) {
            $this->fail(__('Room :room already has a team.', ['room' => $room]));
        }
    }

    private function firstPosition(Event $event): int
    {
        return (int) $event->queueEntries()->min('position') - 1;
    }

    private function lastPosition(Event $event): int
    {
        return (int) $event->queueEntries()->max('position') + 1;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['queue' => $message]);
    }
}
