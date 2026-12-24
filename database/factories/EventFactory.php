<?php

namespace Database\Factories;

use App\Enums\EventStatus;
use App\Models\Event;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->city().' Championship',
            'code' => strtoupper(fake()->unique()->lexify('??????')),
            'description' => fake()->sentence(),
            'event_date' => fake()->dateTimeBetween('+1 week', '+3 months'),
            'location' => fake()->city(),
            'status' => EventStatus::Planning,
        ];
    }
}
