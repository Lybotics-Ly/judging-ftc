<?php

namespace App\Enums;

enum QueueStatus: string
{
    case Waiting = 'waiting';
    case InRoom = 'in_room';
    case Done = 'done';
    case Absent = 'absent';

    /** @return list<self> */
    public function reachableFrom(): array
    {
        return match ($this) {
            self::Waiting => [self::InRoom, self::Done, self::Absent],
            self::InRoom => [self::Waiting, self::Absent],
            self::Done => [self::InRoom],
            self::Absent => [self::Waiting],
        };
    }
}
