<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SignalingNotifierService
{
    public function kickUser(int $userId, string $reason): void
    {
        $this->post('/internal/kick-user', [
            'user_id' => $userId,
            'reason' => $reason,
        ]);
    }

    public function syncBlock(int $blockerId, int $blockedId, string $action): void
    {
        $this->post('/internal/sync-block', [
            'blocker_id' => $blockerId,
            'blocked_id' => $blockedId,
            'action' => $action,
        ]);
    }

    public function terminateSession(string $sessionUuid, string $reason, ?int $triggeredByUserId = null): void
    {
        $this->post('/internal/terminate-session', [
            'session_uuid' => $sessionUuid,
            'reason' => $reason,
            'triggered_by_user_id' => $triggeredByUserId,
        ]);
    }

    private function post(string $path, array $payload): void
    {
        $url = config('services.signaling.url');
        $secret = config('services.signaling.internal_secret');

        if (empty($url) || empty($secret) || app()->runningUnitTests()) {
            return;
        }

        try {
            Http::timeout(2)
                ->withHeaders(['X-Internal-Secret' => $secret])
                ->post($url.$path, $payload);
        } catch (\Throwable $e) {
            Log::warning('Failed to notify signaling server', [
                'path' => $path,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
