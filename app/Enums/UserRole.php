<?php

namespace App\Enums;

enum UserRole: string
{
    case Judge = 'judge';
    case Admin = 'admin';
    case SuperAdmin = 'super_admin';

    public function label(): string
    {
        return match ($this) {
            self::Judge => 'Judge',
            self::Admin => 'Admin',
            self::SuperAdmin => 'Super admin',
        };
    }

    /** @return list<self> */
    public function assignableRoles(): array
    {
        return match ($this) {
            self::Judge => [],
            self::Admin => [self::Judge],
            self::SuperAdmin => self::cases(),
        };
    }
}
