<?php

namespace App\Enums;

enum ModerationAction: string
{
    case None = 'none';
    case Warning = 'warning';
    case Suspended = 'suspended';
    case Banned = 'banned';
}
