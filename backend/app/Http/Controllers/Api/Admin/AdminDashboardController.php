<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\AccountStatus;
use App\Enums\PresenceStatus;
use App\Enums\ReportStatus;
use App\Enums\SessionStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserBlock;
use App\Models\UserReport;
use App\Models\UserStatus;
use App\Models\VideoSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        $totalUsers = User::count();
        $activeUsers = User::where('account_status', AccountStatus::Active->value)
            ->whereNotNull('email_verified_at')
            ->count();

        $onlineStatuses = [
            PresenceStatus::Online->value,
            PresenceStatus::Searching->value,
            PresenceStatus::Connecting->value,
            PresenceStatus::InCall->value,
        ];
        $onlineUsers = UserStatus::whereIn('status', $onlineStatuses)->count();
        $inCallUsers = UserStatus::where('status', PresenceStatus::InCall->value)->count();

        $totalSessions = VideoSession::count();
        $activeSessions = VideoSession::whereIn('status', [
            SessionStatus::Connecting->value,
            SessionStatus::Active->value,
        ])->count();

        $totalReports = UserReport::count();
        $pendingReports = UserReport::whereIn('status', [
            ReportStatus::Pending->value,
            ReportStatus::Reviewing->value,
        ])->count();

        $restrictedUsers = User::whereIn('account_status', [
            AccountStatus::Suspended->value,
            AccountStatus::Banned->value,
        ])->count();

        $totalUserBlocks = UserBlock::count();

        $usersByCountry = DB::table('user_profiles')
            ->join('countries', 'countries.id', '=', 'user_profiles.country_id')
            ->select('countries.id', 'countries.code', 'countries.name', DB::raw('COUNT(user_profiles.id) as users_count'))
            ->groupBy('countries.id', 'countries.code', 'countries.name')
            ->orderByDesc('users_count')
            ->limit(15)
            ->get();

        $sessionsByCountry = DB::table('video_sessions')
            ->join('countries', 'countries.id', '=', 'video_sessions.country_id')
            ->select('countries.id', 'countries.code', 'countries.name', DB::raw('COUNT(video_sessions.id) as sessions_count'))
            ->groupBy('countries.id', 'countries.code', 'countries.name')
            ->orderByDesc('sessions_count')
            ->limit(15)
            ->get();

        $sessionsByScope = VideoSession::query()
            ->select('matched_scope', DB::raw('COUNT(*) as total'))
            ->groupBy('matched_scope')
            ->pluck('total', 'matched_scope');

        $dailySessions = VideoSession::query()
            ->where('started_at', '>=', now()->subDays(6)->startOfDay())
            ->select(DB::raw('DATE(started_at) as date'), DB::raw('COUNT(*) as total'))
            ->groupBy(DB::raw('DATE(started_at)'))
            ->orderBy('date')
            ->get();

        return response()->json([
            'summary' => [
                'total_users' => $totalUsers,
                'active_users' => $activeUsers,
                'online_users' => $onlineUsers,
                'in_call_users' => $inCallUsers,
                'total_sessions' => $totalSessions,
                'active_sessions' => $activeSessions,
                'total_reports' => $totalReports,
                'pending_reports' => $pendingReports,
                'restricted_users' => $restrictedUsers,
                'total_user_blocks' => $totalUserBlocks,
            ],
            'users_by_country' => $usersByCountry,
            'sessions_by_country' => $sessionsByCountry,
            'sessions_by_scope' => $sessionsByScope,
            'daily_sessions_7d' => $dailySessions,
        ]);
    }
}
