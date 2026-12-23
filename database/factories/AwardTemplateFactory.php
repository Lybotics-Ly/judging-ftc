<?php

namespace Database\Factories;

use App\Models\AwardTemplate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AwardTemplate>
 */
class AwardTemplateFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => ucfirst(fake()->word()).' Award',
            'code' => fake()->unique()->lexify('?????-award'),
            'description' => fake()->sentence(),
        ];
    }
}
