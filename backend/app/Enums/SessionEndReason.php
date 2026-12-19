<?php

namespace App\Enums;

enum SessionEndReason: string
{
    case Next = 'next';
    case Stop = 'stop';
    case Disconnect = 'disconnect';
    case Reported = 'reported';
    case Blocked = 'blocked';
    case Timeout = 'timeout';
    case ConnectionFailed = 'connection_failed';
    case AdminTerminated = 'admin_terminated';
}
