<?php

namespace App\Http\Controllers\Api\Realtime;

use App\Http\Controllers\Controller;
use App\Http\Resources\PartnerProfileResource;
use App\Models\VideoSession;
use App\Services\IceServerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebRtcController extends Controller
{
    public function iceServers(Request $request, IceServerService $iceServerService): JsonResponse
    {
        return response()->json($iceServerService->forUser($request->user()));
    }

    public function recentSessions(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $sessions = VideoSession::query()
            ->where(function ($query) use ($userId) {
                $query->where('user_one_id', $userId)
                    ->orWhere('user_two_id', $userId);
            })
            ->with([
                'userOne.profile.country',
                'userOne.profile.province',
                'userOne.profile.city',
                'userTwo.profile.country',
                'userTwo.profile.province',
                'userTwo.profile.city',
            ])
            ->latest('started_at')
            ->limit(20)
            ->get()
            ->map(function (VideoSession $session) use ($userId) {
                $partner = $session->user_one_id === $userId ? $session->userTwo : $session->userOne;

                return [
                    'session_uuid' => $session->session_uuid,
                    'matched_scope' => $session->matched_scope->value,
                    'status' => $session->status->value,
                    'end_reason' => $session->end_reason?->value,
                    'duration_seconds' => $session->duration_seconds,
                    'started_at' => $session->started_at?->toIso8601String(),
                    'ended_at' => $session->ended_at?->toIso8601String(),
                    'partner' => $partner ? new PartnerProfileResource($partner) : null,
                ];
            });

        return response()->json(['data' => $sessions]);
    }
}
