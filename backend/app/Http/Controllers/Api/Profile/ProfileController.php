<?php

namespace App\Http\Controllers\Api\Profile;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdatePrivacyRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $userFields = array_intersect_key($validated, array_flip(['name', 'username']));
        if (! empty($userFields)) {
            if (isset($userFields['username'])) {
                $userFields['username'] = strtolower($userFields['username']);
            }
            $user->update($userFields);
        }

        $profileFields = array_intersect_key($validated, array_flip([
            'display_name',
            'bio',
            'gender',
            'country_id',
            'province_id',
            'city_id',
            'preferred_scope',
        ]));

        if (! empty($profileFields)) {
            $user->profile()->updateOrCreate(
                ['user_id' => $user->id],
                array_merge(['display_name' => $user->name], $profileFields)
            );
        }

        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => new UserResource($user),
        ]);
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['display_name' => $user->name]
        );

        if ($profile->avatar_path && ! str_starts_with($profile->avatar_path, 'http')) {
            Storage::disk('public')->delete($profile->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $profile->update(['avatar_path' => $path]);

        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Foto profil berhasil diunggah.',
            'avatar_url' => $profile->fresh()->avatar_url,
            'user' => new UserResource($user),
        ]);
    }

    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile;

        if ($profile && $profile->avatar_path) {
            if (! str_starts_with($profile->avatar_path, 'http')) {
                Storage::disk('public')->delete($profile->avatar_path);
            }
            $profile->update(['avatar_path' => null]);
        }

        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Foto profil berhasil dihapus.',
            'user' => new UserResource($user),
        ]);
    }

    public function updatePrivacy(UpdatePrivacyRequest $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['display_name' => $user->name]
        );

        $profile->update($request->validated());
        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Pengaturan privasi berhasil diperbarui.',
            'user' => new UserResource($user),
        ]);
    }

    public function acknowledgeMediaConsent(Request $request): JsonResponse
    {
        $request->validate([
            'accepted' => ['required', 'accepted'],
        ]);

        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['display_name' => $user->name]
        );

        $profile->update(['media_consent_acknowledged_at' => now()]);
        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Persetujuan akses kamera dan mikrofon tersimpan.',
            'user' => new UserResource($user),
        ]);
    }
}
