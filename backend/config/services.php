<?php

return [

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', env('APP_URL').'/api/v1/auth/google/callback'),
    ],

    'signaling' => [
        'url' => rtrim((string) env('SIGNALING_SERVER_URL', 'http://127.0.0.1:3001'), '/'),
        'internal_secret' => env('INTERNAL_API_SECRET', ''),
    ],

    'webrtc' => [
        'stun_urls' => array_values(array_filter(array_map('trim', explode(',', (string) env('WEBRTC_STUN_URLS', 'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302'))))),
        'turn_urls' => array_values(array_filter(array_map('trim', explode(',', (string) env('WEBRTC_TURN_URLS', ''))))),
        'turn_username' => env('WEBRTC_TURN_USERNAME'),
        'turn_credential' => env('WEBRTC_TURN_CREDENTIAL'),
        'turn_auth_secret' => env('WEBRTC_TURN_AUTH_SECRET'),
        'turn_ttl' => (int) env('WEBRTC_TURN_TTL', 3600),
    ],

    'frontend' => [
        'url' => rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/'),
    ],

];
