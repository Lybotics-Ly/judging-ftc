<?php

namespace App\Enums;

use Illuminate\Support\Str;

/**
 * Award numbers and place limits as defined in FTC Live 8.1.2 (2026-2027 season).
 */
enum FtcAwardType: int
{
    case JudgesChoice = 1;
    case Control = 4;
    case Design = 6;
    case Innovate = 7;
    case Connect = 8;
    case Think = 9;
    case Inspire = 11;
    case Reach = 25;
    case Sustain = 26;

    /**
     * Places FTC Live accepts for an event size. It rejects the whole import when an award has more.
     */
    public function places(int $teamCount): int
    {
        return match (true) {
            $this === self::JudgesChoice => 3,
            $this === self::Inspire => match (true) {
                $teamCount <= 10 => 1,
                $teamCount <= 20 => 2,
                default => 3,
            },
            default => self::standardPlaces($teamCount),
        };
    }

    public static function standardPlaces(int $teamCount): int
    {
        return match (true) {
            $teamCount <= 20 => 1,
            $teamCount <= 40 => 2,
            default => 3,
        };
    }

    public function inspireCategory(): ?InspireCategory
    {
        return match ($this) {
            self::Control, self::Design, self::Innovate => InspireCategory::Robot,
            self::Connect, self::Reach, self::Sustain => InspireCategory::Team,
            self::Think => InspireCategory::Think,
            self::JudgesChoice, self::Inspire => null,
        };
    }

    public static function guess(string $code, string $name): ?self
    {
        return self::fromText($code) ?? self::fromText($name);
    }

    private static function fromText(string $text): ?self
    {
        return match (Str::of($text)->lower()->before('award')->replaceMatches('/[^a-z]/', '')->toString()) {
            'judges', 'judgeschoice' => self::JudgesChoice,
            'control' => self::Control,
            'design' => self::Design,
            'innovate', 'innovation' => self::Innovate,
            'connect' => self::Connect,
            'think' => self::Think,
            'inspire' => self::Inspire,
            'reach' => self::Reach,
            'sustain' => self::Sustain,
            default => null,
        };
    }
}
