<?php

namespace App\Enums;

enum PresenceStatus: string
{
    case Offline = 'offline';
    case Online = 'online';
    case Searching = 'searching';
    case Connecting = 'connecting';
    case InCall = 'in_call';
}
