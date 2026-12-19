<?php

namespace App\Enums;

enum MatchingScope: string
{
    case City = 'city';
    case Province = 'province';
    case Country = 'country';
    case Global = 'global';
}
