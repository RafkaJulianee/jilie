<?php

namespace App\Http\Controllers\Api\Auth;

use App\Enums\AccountStatus;
use App\Enums\MatchingScope;
use App\Enums\PresenceStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    public function redirect(): JsonResponse
    {
        if (empty(config('services.google.client_id')) || empty(config('services.google.client_secret'))) {
            return response()->json([
                'message' => 'Konfigurasi Google OAuth belum diisi di server (.env GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET).',
            ], 503);
        }

        $url = Socialite::driver('google')
            ->stateless()
            ->redirect()
            ->getTargetUrl();

        return response()->json(['url' => $url]);
    }

    public function callback(): RedirectResponse
    {
        $frontendUrl = config('services.frontend.url');

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Throwable) {
            return redirect($frontendUrl.'/login?oauth_error=google_failed');
        }

        $email = strtolower((string) $googleUser->getEmail());

        $user = User::where('google_id', $googleUser->getId())
            ->orWhere('email', $email)
            ->first();

        if (! $user) {
            $user = DB::transaction(function () use ($googleUser, $email) {
                $baseUsername = Str::slug((string) ($googleUser->getNickname() ?: Str::before($email, '@')), '_');
                $baseUsername = substr($baseUsername ?: 'user', 0, 38);
                $username = $baseUsername;
                $suffix = 1;

                while (User::withTrashed()->where('username', $username)->exists()) {
                    $username = $baseUsername.'_'.$suffix;
                    $suffix++;
                }

                // New OAuth accounts must still complete the 18+ age and safety policy gate.
                $created = User::create([
                    'name' => $googleUser->getName() ?: $username,
                    'username' => $username,
                    'email' => $email,
                    'email_verified_at' => now(),
                    'password' => null,
                    'google_id' => $googleUser->getId(),
                    'role' => UserRole::User,
                    'account_status' => AccountStatus::Active,
                    'is_age_verified' => false,
                ]);

                UserProfile::create([
                    'user_id' => $created->id,
                    'display_name' => $created->name,
                    'avatar_path' => $googleUser->getAvatar(),
                    'preferred_scope' => MatchingScope::Country->value,
                    'show_country' => true,
                    'show_province' => true,
                    'show_city' => false,
                    'allow_text_chat' => true,
                ]);

                UserStatus::create([
                    'user_id' => $created->id,
                    'status' => PresenceStatus::Online,
                    'last_seen_at' => now(),
                ]);

                return $created;
            });
        } else {
            $user->syncSuspensionState();

            if ($user->hasActiveRestriction()) {
                return redirect($frontendUrl.'/login?oauth_error=account_restricted');
            }

            $user->forceFill([
                'google_id' => $googleUser->getId(),
                'email_verified_at' => $user->email_verified_at ?? now(),
            ])->save();
        }

        $token = $user->createToken('google-oauth')->plainTextToken;

        return redirect($frontendUrl.'/auth/google/callback?token='.urlencode($token));
    }
}
