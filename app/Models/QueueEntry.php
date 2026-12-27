<?php

namespace App\Models;

use App\Enums\QueueStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property QueueStatus $status
 * @property CarbonImmutable|null $entered_at
 * @property CarbonImmutable|null $finished_at
 */
#[Fillable(['event_id', 'team_id', 'status', 'room', 'position', 'entered_at', 'finished_at'])]
class QueueEntry extends Model
{
    /** @var array<string, mixed> */
    protected $attributes = ['status' => 'waiting'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'status' => QueueStatus::class,
            'room' => 'integer',
            'position' => 'integer',
            'entered_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }
}
