<?php

namespace App\Services;

class ContentModerationService
{
    private const BLOCKED_PATTERNS = [
        '/\b(porn|bokep|xxx|sex\s*cam|open\s*bo|vcs\s*berbayar)\b/i',
        '/\b(judi\s*online|slot\s*gacor|maxwin|zeus\s*slot)\b/i',
        '/\b(kys|kill\s+yourself|bunuh\s+diri)\b/i',
        '/(https?:\/\/\S+|wa\.me\/\S+|t\.me\/\S+|bit\.ly\/\S+)/i',
    ];

    public function analyze(string $text): array
    {
        $normalized = trim(preg_replace('/\s+/', ' ', $text) ?? '');
        $reasons = [];

        foreach (self::BLOCKED_PATTERNS as $pattern) {
            if (preg_match($pattern, $normalized) === 1) {
                $reasons[] = 'prohibited_content_or_link';
                break;
            }
        }

        if (preg_match('/(.)\1{9,}/u', $normalized) === 1) {
            $reasons[] = 'repeated_characters_spam';
        }

        return [
            'clean_text' => $normalized,
            'is_flagged' => ! empty($reasons),
            'reasons' => $reasons,
        ];
    }
}
