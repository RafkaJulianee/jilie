<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $eligibility = $this->videoChatEligibility();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'email_verified' => $this->hasVerifiedEmail(),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'has_google_linked' => $this->google_id !== null,
            'role' => $this->role?->value ?? $this->role,
            'account_status' => $this->account_status?->value ?? $this->account_status,
            'suspended_until' => $this->suspended_until?->toIso8601String(),
            'ban_reason' => $this->ban_reason,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'is_age_verified' => (bool) $this->is_age_verified,
            'safety_policy_accepted_at' => $this->safety_policy_accepted_at?->toIso8601String(),
            'video_chat_eligibility' => $eligibility,
            'profile' => new UserProfileResource($this->whenLoaded('profile')),
            'presence' => $this->whenLoaded('status', fn () => $this->status ? [
                'status' => $this->status->status?->value ?? $this->status->status,
                'active_scope' => $this->status->active_scope?->value ?? $this->status->active_scope,
                'last_seen_at' => $this->status->last_seen_at?->toIso8601String(),
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
