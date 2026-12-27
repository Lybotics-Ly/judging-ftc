<?php

namespace Database\Factories;

use App\Models\Award;
use App\Models\AwardAssignment;
use App\Models\Team;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AwardAssignment>
 */
class AwardAssignmentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'award_id' => Award::factory(),
            'team_id' => Team::factory(),
            'level' => '1',
        ];
    }
}
