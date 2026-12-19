<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\AccountStatus;
use App\Enums\ModerationAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewReportRequest;
use App\Models\UserReport;
use App\Services\SignalingNotifierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminReportController extends Controller
{
    public function __construct(private readonly SignalingNotifierService $signaling)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = UserReport::query()
            ->with([
                'reporter:id,name,username,email',
                'reportedUser:id,name,username,email,account_status,suspended_until',
                'reportedUser.profile.country',
                'reviewer:id,name,username',
                'videoSession:id,session_uuid,matched_scope,started_at,ended_at,duration_seconds',
            ]);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($reason = $request->query('reason')) {
            $query->where('reason', $reason);
        }

        $perPage = min(100, max(5, (int) $request->query('per_page', 15)));
        $reports = $query->latest()->paginate($perPage);

        return response()->json($reports);
    }

    public function show(UserReport $report): JsonResponse
    {
        $report->load([
            'reporter:id,name,username,email',
            'reportedUser.profile.country',
            'reviewer:id,name,username',
            'videoSession.messages' => fn ($q) => $q->with('sender:id,username')->latest('created_at')->limit(50),
        ]);

        return response()->json(['data' => $report]);
    }

    public function review(ReviewReportRequest $request, UserReport $report): JsonResponse
    {
        $validated = $request->validated();
        $action = ModerationAction::from($validated['action_taken']);

        $report->update([
            'status' => $validated['status'],
            'action_taken' => $action,
            'moderator_notes' => $validated['moderator_notes'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        $reportedUser = $report->reportedUser;

        if ($reportedUser && ! $reportedUser->isAdmin()) {
            if ($action === ModerationAction::Suspended) {
                $reportedUser->update([
                    'account_status' => AccountStatus::Suspended,
                    'suspended_until' => $validated['suspended_until'],
                    'ban_reason' => $validated['moderator_notes'] ?: 'Pelanggaran pedoman komunitas ('.$report->reason->value.').',
                ]);
                $reportedUser->tokens()->delete();
                $this->signaling->kickUser($reportedUser->id, 'account_suspended');
            } elseif ($action === ModerationAction::Banned) {
                $reportedUser->update([
                    'account_status' => AccountStatus::Banned,
                    'suspended_until' => null,
                    'ban_reason' => $validated['moderator_notes'] ?: 'Pemblokiran permanen atas pelanggaran ('.$report->reason->value.').',
                ]);
                $reportedUser->tokens()->delete();
                $this->signaling->kickUser($reportedUser->id, 'account_banned');
            }
        }

        $report->load(['reporter:id,name,username', 'reportedUser:id,name,username,account_status', 'reviewer:id,name,username']);

        return response()->json([
            'message' => 'Laporan berhasil ditindaklanjuti.',
            'data' => $report,
        ]);
    }
}
