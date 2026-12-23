<?php

namespace App\Services;

use App\Enums\FtcAwardType;
use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\Event;
use Illuminate\Database\Eloquent\Collection;

class FtcLiveExportService
{
    /**
     * FTC Live has one entry per award type, so only the first award of each type is matched.
     *
     * @param  Collection<int, Award>  $awards
     * @return array<int, FtcAwardType>
     */
    public function match(Collection $awards): array
    {
        $matched = [];

        foreach ($awards as $award) {
            $type = FtcAwardType::guess($award->code, $award->name);

            if ($type !== null && ! in_array($type, $matched, true)) {
                $matched[$award->id] = $type;
            }
        }

        return $matched;
    }

    /** @return list<array{type: int, subType: int, place: int, team: int, comment?: string}> */
    public function entries(Event $event): array
    {
        $awards = $event->awards()->orderBy('name')->get();
        $types = $this->match($awards);
        $teamCount = $event->activeTeams()->count();
        $entries = [];

        $winners = AwardAssignment::query()
            ->whereIn('award_id', array_keys($types))
            ->with('team')
            ->orderBy('award_id')
            ->orderBy('level')
            ->get();

        foreach ($winners as $winner) {
            $type = $types[$winner->award_id];

            if ($winner->team !== null && (int) $winner->level <= $type->places($teamCount)) {
                $entries[] = [
                    'type' => $type->value,
                    'subType' => 0,
                    'place' => (int) $winner->level,
                    'team' => $winner->team->team_number,
                    ...($winner->comment === null ? [] : ['comment' => $winner->comment]),
                ];
            }
        }

        return $entries;
    }
}
