<?php

namespace App\Enums;

enum ReportReason: string
{
    case NuditySexual = 'nudity_sexual';
    case Harassment = 'harassment';
    case HateSpeech = 'hate_speech';
    case SpamScam = 'spam_scam';
    case Underage = 'underage';
    case Violence = 'violence';
    case Impersonation = 'impersonation';
    case Other = 'other';
}
