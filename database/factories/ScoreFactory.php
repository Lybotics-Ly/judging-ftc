<?php

namespace Database\Factories;

use App\Models\Award;
use App\Models\Criterion;
use App\Models\Score;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Score>
 */
class ScoreFactory extends Factory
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
            'criterion_id' => Criterion::factory(),
            'team_id' => Team::factory(),
            'judge_id' => User::factory(),
            'score' => 5,
            'submitted_at' => now(),
        ];
    }
}
