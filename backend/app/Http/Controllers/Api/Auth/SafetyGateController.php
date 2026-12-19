<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SafetyVerificationRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class SafetyGateController extends Controller
{
    public function complete(SafetyVerificationRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $user->forceFill([
            'date_of_birth' => $validated['date_of_birth'],
            'is_age_verified' => true,
            'safety_policy_accepted_at' => now(),
        ])->save();

        if (isset($validated['country_id'])) {
            $user->profile()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'display_name' => $user->profile?->display_name ?? $user->name,
                    'country_id' => $validated['country_id'],
                    'province_id' => $validated['province_id'] ?? null,
                    'city_id' => $validated['city_id'] ?? null,
                ]
            );
        }

        $user->load(['profile.country', 'profile.province', 'profile.city', 'status']);

        return response()->json([
            'message' => 'Pemeriksaan usia dan persetujuan kebijakan keamanan berhasil disimpan.',
            'user' => new UserResource($user),
        ]);
    }
}
