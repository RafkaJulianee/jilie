<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

class VerificationController extends Controller
{
    public function verify(Request $request, int $id, string $hash): JsonResponse|RedirectResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            if ($request->wantsJson()) {
                return response()->json(['message' => 'Tautan verifikasi tidak valid.'], 403);
            }

            return redirect(config('services.frontend.url').'/login?verified=invalid');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Email berhasil diverifikasi.',
                'email_verified' => true,
            ]);
        }

        return redirect(config('services.frontend.url').'/login?verified=1');
    }

    public function resend(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Email Anda sudah terverifikasi.',
                'email_verified' => true,
            ]);
        }

        $user->sendEmailVerificationNotification();

        $payload = [
            'message' => 'Tautan verifikasi email telah dikirim ulang.',
        ];

        if (app()->isLocal() && config('mail.default') === 'log') {
            $payload['dev_verification_url'] = URL::temporarySignedRoute(
                'api.verification.verify',
                now()->addMinutes(60),
                [
                    'id' => $user->getKey(),
                    'hash' => sha1($user->getEmailForVerification()),
                ]
            );
        }

        return response()->json($payload);
    }
}
