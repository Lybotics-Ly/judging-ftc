<?php

namespace Database\Factories;

use App\Models\AwardTemplate;
use App\Models\CriterionTemplate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CriterionTemplate>
 */
class CriterionTemplateFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'award_template_id' => AwardTemplate::factory(),
            'name' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'weight' => 100,
            'max_score' => 10,
            'display_order' => 0,
        ];
    }
}
