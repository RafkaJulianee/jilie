<?php

namespace App\Services;

use App\Models\User;

class IceServerService
{
    public function forUser(User $user): array
    {
        $config = config('services.webrtc', []);
        $iceServers = [];

        $stunUrls = $config['stun_urls'] ?? [];
        if (! empty($stunUrls)) {
            $iceServers[] = [
                'urls' => count($stunUrls) === 1 ? $stunUrls[0] : $stunUrls,
            ];
        }

        $turnUrls = $config['turn_urls'] ?? [];
        if (! empty($turnUrls)) {
            $turnEntry = [
                'urls' => count($turnUrls) === 1 ? $turnUrls[0] : $turnUrls,
            ];

            // Prefer Coturn ephemeral HMAC credentials when an auth secret is configured.
            if (! empty($config['turn_auth_secret'])) {
                $ttl = max(300, (int) ($config['turn_ttl'] ?? 3600));
                $username = (time() + $ttl).':user_'.$user->id;
                $credential = base64_encode(hash_hmac('sha1', $username, (string) $config['turn_auth_secret'], true));
                $turnEntry['username'] = $username;
                $turnEntry['credential'] = $credential;
            } elseif (! empty($config['turn_username']) && ! empty($config['turn_credential'])) {
                $turnEntry['username'] = (string) $config['turn_username'];
                $turnEntry['credential'] = (string) $config['turn_credential'];
            }

            $iceServers[] = $turnEntry;
        }

        return [
            'iceServers' => $iceServers,
            'iceCandidatePoolSize' => 4,
        ];
    }
}
