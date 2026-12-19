<?php

namespace App\Http\Controllers\Api\Internal;

use App\Enums\MatchingScope;
use App\Enums\PresenceStatus;
use App\Enums\SessionEndReason;
use App\Enums\SessionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\PartnerProfileResource;
use App\Models\ChatMessage;
use App\Models\User;
use App\Models\UserStatus;
use App\Models\VideoSession;
use App\Services\ContentModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class SignalingInternalController extends Controller
{
    public function socketAuth(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
        ]);

        $accessToken = PersonalAccessToken::findToken($validated['token']);

        if (! $accessToken || ! ($accessToken->tokenable instanceof User)) {
            return response()->json(['message' => 'Invalid Sanctum token.'], 401);
        }

        /** @var User $user */
        $user = $accessToken->tokenable->load(['profile.country', 'profile.province', 'profile.city']);
        $user->syncSuspensionState();

        $eligibility = $user->videoChatEligibility();

        if (! $eligibility['eligible']) {
            return response()->json([
                'message' => 'User is not eligible for video chat.',
                'eligibility' => $eligibility,
            ], 403);
        }

        $profile = $user->profile;

        return response()->json([
            'user_id' => $user->id,
            'role' => $user->role->value,
            'region' => [
                'country_id' => $profile?->country_id,
                'province_id' => $profile?->province_id,
                'city_id' => $profile?->city_id,
                'preferred_scope' => $profile?->preferred_scope?->value ?? MatchingScope::Country->value,
            ],
            'allow_text_chat' => (bool) ($profile?->allow_text_chat ?? true),
            'blocked_user_ids' => $user->mutualBlockedUserIds(),
            'partner_card' => (new PartnerProfileResource($user))->resolve(),
        ]);
    }

    public function updateUserStatus(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::enum(PresenceStatus::class)],
            'active_scope' => ['nullable', Rule::enum(MatchingScope::class)],
            'socket_id' => ['nullable', 'string', 'max:100'],
            'current_session_uuid' => ['nullable', 'uuid'],
        ]);

        $sessionId = null;
        if (! empty($validated['current_session_uuid'])) {
            $sessionId = VideoSession::where('session_uuid', $validated['current_session_uuid'])->value('id');
        }

        UserStatus::updateOrCreate(
            ['user_id' => $user->id],
            [
                'status' => $validated['status'],
                'active_scope' => $validated['active_scope'] ?? null,
                'socket_id' => $validated['socket_id'] ?? null,
                'current_session_id' => $sessionId,
                'last_seen_at' => now(),
            ]
        );

        return response()->json(['ok' => true]);
    }

    public function createSession(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_one_id' => ['required', 'integer', 'exists:users,id'],
            'user_two_id' => ['required', 'integer', 'exists:users,id', 'different:user_one_id'],
            'matched_scope' => ['required', Rule::enum(MatchingScope::class)],
        ]);

        $userOne = User::with(['profile.country', 'profile.province', 'profile.city'])->findOrFail($validated['user_one_id']);
        $userTwo = User::with(['profile.country', 'profile.province', 'profile.city'])->findOrFail($validated['user_two_id']);

        $sameCountry = $userOne->profile?->country_id && $userOne->profile->country_id === $userTwo->profile?->country_id;
        $sameProvince = $sameCountry && $userOne->profile?->province_id && $userOne->profile->province_id === $userTwo->profile?->province_id;
        $sameCity = $sameProvince && $userOne->profile?->city_id && $userOne->profile->city_id === $userTwo->profile?->city_id;

        $session = VideoSession::create([
            'session_uuid' => (string) Str::uuid(),
            'user_one_id' => $userOne->id,
            'user_two_id' => $userTwo->id,
            'matched_scope' => $validated['matched_scope'],
            'country_id' => $sameCountry ? $userOne->profile->country_id : $userOne->profile?->country_id,
            'province_id' => $sameProvince ? $userOne->profile->province_id : null,
            'city_id' => $sameCity ? $userOne->profile->city_id : null,
            'status' => SessionStatus::Connecting,
            'started_at' => now(),
        ]);

        UserStatus::whereIn('user_id', [$userOne->id, $userTwo->id])->update([
            'status' => PresenceStatus::Connecting->value,
            'current_session_id' => $session->id,
            'last_seen_at' => now(),
        ]);

        return response()->json([
            'session_uuid' => $session->session_uuid,
            'video_session_id' => $session->id,
            'user_one_card' => (new PartnerProfileResource($userOne))->resolve(),
            'user_two_card' => (new PartnerProfileResource($userTwo))->resolve(),
        ], 201);
    }

    public function markSessionConnected(string $sessionUuid): JsonResponse
    {
        $session = VideoSession::where('session_uuid', $sessionUuid)->firstOrFail();

        if ($session->status === SessionStatus::Connecting) {
            $session->update([
                'status' => SessionStatus::Active,
                'connected_at' => now(),
            ]);

            UserStatus::whereIn('user_id', [$session->user_one_id, $session->user_two_id])->update([
                'status' => PresenceStatus::InCall->value,
                'last_seen_at' => now(),
            ]);
        }

        return response()->json(['ok' => true, 'status' => $session->status->value]);
    }

    public function endSession(Request $request, string $sessionUuid): JsonResponse
    {
        $validated = $request->validate([
            'ended_by_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'end_reason' => ['required', Rule::enum(SessionEndReason::class)],
            'failed' => ['sometimes', 'boolean'],
        ]);

        $session = VideoSession::where('session_uuid', $sessionUuid)->firstOrFail();

        if (in_array($session->status, [SessionStatus::Connecting, SessionStatus::Active], true)) {
            $now = now();
            $duration = $session->connected_at ? (int) $session->connected_at->diffInSeconds($now) : 0;

            $session->update([
                'status' => $request->boolean('failed') ? SessionStatus::Failed : SessionStatus::Ended,
                'ended_by_user_id' => $validated['ended_by_user_id'] ?? null,
                'end_reason' => $validated['end_reason'],
                'ended_at' => $now,
                'duration_seconds' => $duration,
            ]);
        }

        UserStatus::whereIn('user_id', [$session->user_one_id, $session->user_two_id])
            ->where('current_session_id', $session->id)
            ->update([
                'current_session_id' => null,
                'last_seen_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'duration_seconds' => $session->duration_seconds,
        ]);
    }

    public function storeMessage(Request $request, string $sessionUuid, ContentModerationService $moderation): JsonResponse
    {
        $validated = $request->validate([
            'sender_id' => ['required', 'integer', 'exists:users,id'],
            'message' => ['required', 'string', 'min:1', 'max:500'],
        ]);

        $session = VideoSession::where('session_uuid', $sessionUuid)->firstOrFail();

        if (! $session->includesUser((int) $validated['sender_id'])) {
            return response()->json(['message' => 'Sender does not belong to this session.'], 403);
        }

        $analysis = $moderation->analyze($validated['message']);

        $chatMessage = ChatMessage::create([
            'video_session_id' => $session->id,
            'sender_id' => (int) $validated['sender_id'],
            'message' => $analysis['clean_text'],
            'is_flagged' => $analysis['is_flagged'],
            'created_at' => now(),
        ]);

        return response()->json([
            'id' => $chatMessage->id,
            'is_flagged' => $chatMessage->is_flagged,
            'reasons' => $analysis['reasons'],
            'created_at' => $chatMessage->created_at->toIso8601String(),
        ], 201);
    }
}
