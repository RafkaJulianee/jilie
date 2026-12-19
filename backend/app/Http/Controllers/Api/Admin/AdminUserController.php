<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\AccountStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Models\User;
use App\Services\SignalingNotifierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function __construct(private readonly SignalingNotifierService $signaling)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->with(['profile.country', 'profile.province', 'profile.city', 'status'])
            ->withCount(['reportsReceived', 'sessionsAsUserOne', 'sessionsAsUserTwo']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%'.$search.'%')
                    ->orWhere('username', 'like', '%'.$search.'%')
                    ->orWhere('email', 'like', '%'.$search.'%');
            });
        }

        if ($status = $request->query('account_status')) {
            $query->where('account_status', $status);
        }

        if ($role = $request->query('role')) {
            $query->where('role', $role);
        }

        if ($countryId = $request->query('country_id')) {
            $query->whereHas('profile', fn ($p) => $p->where('country_id', $countryId));
        }

        $perPage = min(100, max(5, (int) $request->query('per_page', 15)));
        $users = $query->latest()->paginate($perPage);

        return response()->json($users);
    }

    public function show(User $user): JsonResponse
    {
        $user->load(['profile.country', 'profile.province', 'profile.city', 'status'])
            ->loadCount(['reportsReceived', 'reportsSubmitted', 'blocksInitiated', 'blocksReceived', 'sessionsAsUserOne', 'sessionsAsUserTwo']);

        return response()->json(['data' => $user]);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Anda tidak dapat mengubah status akun sendiri.'], 422);
        }

        if ($user->isAdmin() && ! $request->user()->isAdmin()) {
            return response()->json(['message' => 'Tidak memiliki izin untuk membatasi akun administrator.'], 403);
        }

        $validated = $request->validated();
        $newStatus = AccountStatus::from($validated['account_status']);

        $user->update([
            'account_status' => $newStatus,
            'suspended_until' => $newStatus === AccountStatus::Suspended ? $validated['suspended_until'] : null,
            'ban_reason' => $newStatus === AccountStatus::Active ? null : ($validated['ban_reason'] ?? null),
        ]);

        if ($newStatus !== AccountStatus::Active) {
            $user->tokens()->delete();
            $this->signaling->kickUser($user->id, 'account_'.$newStatus->value);
        }

        $user->load(['profile.country', 'status']);

        return response()->json([
            'message' => 'Status akun pengguna berhasil diperbarui.',
            'data' => $user,
        ]);
    }
}
