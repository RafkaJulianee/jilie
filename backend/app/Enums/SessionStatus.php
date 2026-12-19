<?php

namespace App\Enums;

enum SessionStatus: string
{
    case Connecting = 'connecting';
    case Active = 'active';
    case Ended = 'ended';
    case Failed = 'failed';
}
