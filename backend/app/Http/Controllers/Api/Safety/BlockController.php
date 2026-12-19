<?php

namespace App\Http\Controllers\Api\Safety;

use App\Enums\SessionEndReason;
use App\Enums\SessionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Safety\StoreBlockRequest;
use App\Models\User;
use App\Models\UserBlock;
use App\Models\VideoSession;
use App\Services\SignalingNotifierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BlockController extends Controller
{
    public function __construct(private readonly SignalingNotifierService $signaling)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $blocks = UserBlock::query()
            ->where('blocker_id', $request->user()->id)
            ->with(['blocked.profile.country'])
            ->latest('created_at')
            ->get()
            ->map(fn (UserBlock $block) => [
                'id' => $block->id,
                'blocked_user_id' => $block->blocked_id,
                'username' => $block->blocked?->username,
                'display_name' => $block->blocked?->profile?->display_name ?? $block->blocked?->name,
                'avatar_url' => $block->blocked?->profile?->avatar_url,
                'reason' => $block->reason,
                'created_at' => $block->created_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $blocks]);
    }

    public function store(StoreBlockRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $blocker = $request->user();
        $blockedId = (int) $validated['blocked_user_id'];

        $block = UserBlock::firstOrCreate(
            [
                'blocker_id' => $blocker->id,
                'blocked_id' => $blockedId,
            ],
            [
                'reason' => $validated['reason'] ?? null,
            ]
        );

        $this->signaling->syncBlock($blocker->id, $blockedId, 'block');

        if (! empty($validated['session_uuid'])) {
            $session = VideoSession::where('session_uuid', $validated['session_uuid'])->first();
            if ($session && $session->includesUser($blocker->id) && in_array($session->status, [SessionStatus::Connecting, SessionStatus::Active], true)) {
                $now = now();
                $duration = $session->connected_at ? (int) $session->connected_at->diffInSeconds($now) : 0;
                $session->update([
                    'status' => SessionStatus::Ended,
                    'ended_by_user_id' => $blocker->id,
                    'end_reason' => SessionEndReason::Blocked,
                    'ended_at' => $now,
                    'duration_seconds' => $duration,
                ]);
                $this->signaling->terminateSession($session->session_uuid, SessionEndReason::Blocked->value, $blocker->id);
            }
        }

        return response()->json([
            'message' => 'Pengguna berhasil diblokir dan tidak akan dipasangkan kembali.',
            'data' => [
                'id' => $block->id,
                'blocked_user_id' => $block->blocked_id,
            ],
        ], 201);
    }

    public function destroy(Request $request, User $blockedUser): JsonResponse
    {
        $deleted = UserBlock::where('blocker_id', $request->user()->id)
            ->where('blocked_id', $blockedUser->id)
            ->delete();

        if ($deleted === 0) {
            return response()->json(['message' => 'Pengguna tidak ditemukan pada daftar blokir Anda.'], 404);
        }

        $this->signaling->syncBlock($request->user()->id, $blockedUser->id, 'unblock');

        return response()->json(['message' => 'Blokir pengguna telah dibuka.']);
    }
}
