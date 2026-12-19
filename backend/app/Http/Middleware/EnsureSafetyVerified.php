<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSafetyVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user()?->loadMissing('profile');

        if (! $user) {
            return response()->json(['message' => 'Autentikasi diperlukan.'], 401);
        }

        $eligibility = $user->videoChatEligibility();

        if (! $eligibility['eligible']) {
            return response()->json([
                'message' => 'Lengkapi verifikasi akun, usia (18+), kebijakan keamanan, dan wilayah profil sebelum mengakses video chat.',
                'eligibility' => $eligibility,
            ], 403);
        }

        return $next($request);
    }
}
