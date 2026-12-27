<?php

namespace App\Enums;

enum ScoreAction: string
{
    case Submitted = 'submitted';
    case Edited = 'edited';
    case Returned = 'returned';
}
