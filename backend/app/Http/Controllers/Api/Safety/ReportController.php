<?php

namespace App\Http\Controllers\Api\Safety;

use App\Enums\AccountStatus;
use App\Enums\ReportStatus;
use App\Enums\SessionEndReason;
use App\Enums\SessionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Safety\StoreReportRequest;
use App\Models\User;
use App\Models\UserBlock;
use App\Models\UserReport;
use App\Models\VideoSession;
use App\Services\SignalingNotifierService;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function __construct(private readonly SignalingNotifierService $signaling)
    {
    }

    public function store(StoreReportRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $reporter = $request->user();
        $reportedId = (int) $validated['reported_user_id'];

        $session = null;
        if (! empty($validated['session_uuid'])) {
            $session = VideoSession::where('session_uuid', $validated['session_uuid'])->first();
            if ($session && ! $session->includesUser($reporter->id)) {
                return response()->json(['message' => 'Anda tidak terlibat dalam sesi video tersebut.'], 403);
            }
        }

        $report = UserReport::create([
            'reporter_id' => $reporter->id,
            'reported_user_id' => $reportedId,
            'video_session_id' => $session?->id,
            'reason' => $validated['reason'],
            'description' => $validated['description'] ?? null,
            'status' => ReportStatus::Pending,
        ]);

        if ($request->boolean('also_block', true)) {
            UserBlock::firstOrCreate(
                ['blocker_id' => $reporter->id, 'blocked_id' => $reportedId],
                ['reason' => 'Diblokir saat melaporkan: '.$validated['reason']]
            );
            $this->signaling->syncBlock($reporter->id, $reportedId, 'block');
        }

        if ($session && in_array($session->status, [SessionStatus::Connecting, SessionStatus::Active], true)) {
            $now = now();
            $duration = $session->connected_at ? (int) $session->connected_at->diffInSeconds($now) : 0;

            $session->update([
                'status' => SessionStatus::Ended,
                'ended_by_user_id' => $reporter->id,
                'end_reason' => SessionEndReason::Reported,
                'ended_at' => $now,
                'duration_seconds' => $duration,
            ]);

            $this->signaling->terminateSession($session->session_uuid, SessionEndReason::Reported->value, $reporter->id);
        }

        // Auto-suspend accounts that collect 5+ distinct reporter complaints in 24h pending review.
        $uniqueReporters24h = UserReport::where('reported_user_id', $reportedId)
            ->where('created_at', '>=', now()->subDay())
            ->distinct('reporter_id')
            ->count('reporter_id');

        if ($uniqueReporters24h >= 5) {
            $reportedUser = User::find($reportedId);
            if ($reportedUser && ! $reportedUser->isAdmin() && $reportedUser->account_status === AccountStatus::Active) {
                $reportedUser->update([
                    'account_status' => AccountStatus::Suspended,
                    'suspended_until' => now()->addDay(),
                    'ban_reason' => 'Penangguhan otomatis 24 jam karena menerima beberapa laporan pelanggaran.',
                ]);
                $reportedUser->tokens()->delete();
                $this->signaling->kickUser($reportedId, 'auto_suspended_pending_review');
            }
        }

        return response()->json([
            'message' => 'Laporan Anda telah dikirim ke tim moderasi.',
            'data' => [
                'id' => $report->id,
                'status' => $report->status->value,
                'reason' => $report->reason->value,
            ],
        ], 201);
    }
}
