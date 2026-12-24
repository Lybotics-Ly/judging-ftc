<?php

namespace App\Enums;

enum EventStatus: string
{
    case Planning = 'planning';
    case Registration = 'registration';
    case Judging = 'judging';
    case Deliberation = 'deliberation';
    case Completed = 'completed';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Planning => __('Planning'),
            self::Registration => __('Registration open'),
            self::Judging => __('Judging'),
            self::Deliberation => __('Deliberation'),
            self::Completed => __('Completed'),
            self::Archived => __('Archived'),
        };
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $status): array => ['value' => $status->value, 'label' => $status->label()], self::cases());
    }
}
