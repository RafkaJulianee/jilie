<?php

namespace App\Models;

use App\Enums\MatchingScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class UserProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'display_name',
        'bio',
        'avatar_path',
        'gender',
        'country_id',
        'province_id',
        'city_id',
        'preferred_scope',
        'show_country',
        'show_province',
        'show_city',
        'allow_text_chat',
        'media_consent_acknowledged_at',
    ];

    protected $appends = ['avatar_url'];

    protected function casts(): array
    {
        return [
            'preferred_scope' => MatchingScope::class,
            'show_country' => 'boolean',
            'show_province' => 'boolean',
            'show_city' => 'boolean',
            'allow_text_chat' => 'boolean',
            'media_consent_acknowledged_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function getAvatarUrlAttribute(): ?string
    {
        if (! $this->avatar_path) {
            return null;
        }

        if (str_starts_with($this->avatar_path, 'http://') || str_starts_with($this->avatar_path, 'https://')) {
            return $this->avatar_path;
        }

        return Storage::disk('public')->url($this->avatar_path);
    }

    // Exposes only the region labels permitted by the user's privacy settings.
    public function publicLocationSummary(): array
    {
        return [
            'country' => $this->show_country ? $this->country?->name : null,
            'country_code' => $this->show_country ? $this->country?->code : null,
            'province' => $this->show_province ? $this->province?->name : null,
            'city' => $this->show_city ? $this->city?->name : null,
        ];
    }
}
