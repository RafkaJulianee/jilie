<?php

namespace App\Http\Controllers\Api\Auth;

use App\Enums\AccountStatus;
use App\Enums\MatchingScope;
use App\Enums\PresenceStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'username' => strtolower($validated['username']),
                'email' => strtolower($validated['email']),
                'password' => $validated['password'],
                'role' => UserRole::User,
                'account_status' => AccountStatus::Active,
                'date_of_birth' => $validated['date_of_birth'],
                'is_age_verified' => true,
                'safety_policy_accepted_at' => now(),
            ]);

            UserProfile::create([
                'user_id' => $user->id,
                'display_name' => $validated['name'],
                'country_id' => $validated['country_id'],
                'province_id' => $validated['province_id'] ?? null,
                'city_id' => $validated['city_id'] ?? null,
                'preferred_scope' => $validated['preferred_scope'] ?? MatchingScope::Country->value,
                'show_country' => true,
                'show_province' => true,
                'show_city' => false,
                'allow_text_chat' => true,
            ]);

            UserStatus::create([
                'user_id' => $user->id,
                'status' => PresenceStatus::Offline,
                'last_seen_at' => now(),
            ]);

            return $user;
        });

        $user->sendEmailVerificationNotification();

        $token = $user->createToken('web-client')->plainTextToken;
        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        $payload = [
            'message' => 'Registrasi berhasil. Silakan verifikasi email Anda untuk mulai menggunakan video chat.',
            'token' => $token,
            'user' => new UserResource($user),
        ];

        // Expose signed link only in local log-mailer mode so local setup can verify without SMTP.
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

        return response()->json($payload, 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $login = strtolower(trim($request->string('login')->toString()));
        $field = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        $user = User::where($field, $login)->first();

        if (! $user || ! $user->password || ! Hash::check($request->string('password')->toString(), $user->password)) {
            return response()->json([
                'message' => 'Email/username atau kata sandi tidak sesuai.',
            ], 422);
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

        $token = $user->createToken('web-client')->plainTextToken;

        UserStatus::updateOrCreate(
            ['user_id' => $user->id],
            [
                'status' => PresenceStatus::Online,
                'last_seen_at' => now(),
            ]
        );

        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => new UserResource($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $user->currentAccessToken()?->delete();

            UserStatus::where('user_id', $user->id)->update([
                'status' => PresenceStatus::Offline->value,
                'socket_id' => null,
                'active_scope' => null,
                'current_session_id' => null,
                'last_seen_at' => now(),
            ]);
        }

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->syncSuspensionState();
        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }
}
