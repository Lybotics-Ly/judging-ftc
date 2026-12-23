<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * @property bool $can_score
 * @property bool $can_deliberate
 */
class EventUser extends Pivot
{
    protected $table = 'event_user';

    public $incrementing = true;

    /** @return BelongsTo<Event, $this> */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'can_score' => 'boolean',
            'can_deliberate' => 'boolean',
        ];
    }
}
