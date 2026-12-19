<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Autentikasi diperlukan.'], 401);
        }

        $user->syncSuspensionState();

        if ($user->hasActiveRestriction()) {
            return response()->json([
                'message' => 'Akun Anda sedang dibatasi oleh tim moderasi.',
                'account_status' => $user->account_status->value,
                'suspended_until' => $user->suspended_until?->toIso8601String(),
                'reason' => $user->ban_reason,
            ], 403);
        }

        return $next($request);
    }
}
