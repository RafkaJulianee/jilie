<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// Strict sanitized representation shared with video chat partners.
class PartnerProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $profile = $this->profile;

        return [
            'id' => $this->id,
            'username' => $this->username,
            'display_name' => $profile?->display_name ?? $this->name,
            'avatar_url' => $profile?->avatar_url,
            'allow_text_chat' => (bool) ($profile?->allow_text_chat ?? true),
            'location' => $profile ? $profile->publicLocationSummary() : [
                'country' => null,
                'country_code' => null,
                'province' => null,
                'city' => null,
            ],
        ];
    }
}
