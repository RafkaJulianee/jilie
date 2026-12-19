<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'display_name' => $this->display_name,
            'bio' => $this->bio,
            'avatar_url' => $this->avatar_url,
            'gender' => $this->gender,
            'country_id' => $this->country_id,
            'province_id' => $this->province_id,
            'city_id' => $this->city_id,
            'country' => $this->whenLoaded('country', fn () => $this->country ? [
                'id' => $this->country->id,
                'code' => $this->country->code,
                'name' => $this->country->name,
            ] : null),
            'province' => $this->whenLoaded('province', fn () => $this->province ? [
                'id' => $this->province->id,
                'name' => $this->province->name,
            ] : null),
            'city' => $this->whenLoaded('city', fn () => $this->city ? [
                'id' => $this->city->id,
                'type' => $this->city->type,
                'name' => $this->city->name,
            ] : null),
            'preferred_scope' => $this->preferred_scope?->value ?? $this->preferred_scope,
            'privacy' => [
                'show_country' => (bool) $this->show_country,
                'show_province' => (bool) $this->show_province,
                'show_city' => (bool) $this->show_city,
                'allow_text_chat' => (bool) $this->allow_text_chat,
            ],
            'media_consent_acknowledged_at' => $this->media_consent_acknowledged_at?->toIso8601String(),
        ];
    }
}
