<?php

namespace Database\Factories;

use App\Models\Award;
use App\Models\Criterion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Criterion>
 */
class CriterionFactory extends Factory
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
            'name' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'weight' => 100,
            'max_score' => 10,
            'display_order' => 0,
        ];
    }
}
