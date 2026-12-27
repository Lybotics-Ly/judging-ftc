<?php

namespace App\Enums;

/**
 * An Inspire winner must be a strong contender in each of these award categories (competition manual, section 6.3.1).
 */
enum InspireCategory: string
{
    case Robot = 'robot';
    case Team = 'team';
    case Think = 'think';
}
