<?php

namespace App\Models;

use App\Enums\AccountStatus;
use App\Enums\UserRole;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'username',
        'email',
        'email_verified_at',
        'password',
        'google_id',
        'role',
        'account_status',
        'suspended_until',
        'ban_reason',
        'date_of_birth',
        'is_age_verified',
        'safety_policy_accepted_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'account_status' => AccountStatus::class,
            'suspended_until' => 'datetime',
            'date_of_birth' => 'date',
            'is_age_verified' => 'boolean',
            'safety_policy_accepted_at' => 'datetime',
        ];
    }

    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    public function status(): HasOne
    {
        return $this->hasOne(UserStatus::class);
    }

    public function sessionsAsUserOne(): HasMany
    {
        return $this->hasMany(VideoSession::class, 'user_one_id');
    }

    public function sessionsAsUserTwo(): HasMany
    {
        return $this->hasMany(VideoSession::class, 'user_two_id');
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(ChatMessage::class, 'sender_id');
    }

    public function reportsSubmitted(): HasMany
    {
        return $this->hasMany(UserReport::class, 'reporter_id');
    }

    public function reportsReceived(): HasMany
    {
        return $this->hasMany(UserReport::class, 'reported_user_id');
    }

    public function blocksInitiated(): HasMany
    {
        return $this->hasMany(UserBlock::class, 'blocker_id');
    }

    public function blocksReceived(): HasMany
    {
        return $this->hasMany(UserBlock::class, 'blocked_id');
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function isModeratorOrAdmin(): bool
    {
        return in_array($this->role, [UserRole::Admin, UserRole::Moderator], true);
    }

    public function hasActiveRestriction(): bool
    {
        if ($this->account_status === AccountStatus::Banned) {
            return true;
        }

        if ($this->account_status === AccountStatus::Suspended) {
            if ($this->suspended_until === null || $this->suspended_until->isFuture()) {
                return true;
            }
        }

        return false;
    }

    // Automatically lifts expired temporary suspensions when checked.
    public function syncSuspensionState(): void
    {
        if (
            $this->account_status === AccountStatus::Suspended
            && $this->suspended_until !== null
            && $this->suspended_until->isPast()
        ) {
            $this->forceFill([
                'account_status' => AccountStatus::Active,
                'suspended_until' => null,
            ])->save();
        }
    }

    public function videoChatEligibility(): array
    {
        $profile = $this->profile;
        $checks = [
            'account_active' => ! $this->hasActiveRestriction(),
            'email_verified' => $this->hasVerifiedEmail(),
            'age_verified' => (bool) $this->is_age_verified && $this->date_of_birth !== null && $this->date_of_birth->age >= 18,
            'safety_policy_accepted' => $this->safety_policy_accepted_at !== null,
            'location_configured' => $profile !== null && $profile->country_id !== null,
        ];

        return [
            'eligible' => ! in_array(false, $checks, true),
            'checks' => $checks,
        ];
    }

    // Returns user IDs blocked in either direction so matching prevents encounters both ways.
    public function mutualBlockedUserIds(): array
    {
        $blockedByMe = $this->blocksInitiated()->pluck('blocked_id')->all();
        $blockedMe = $this->blocksReceived()->pluck('blocker_id')->all();

        return array_values(array_unique(array_map('intval', array_merge($blockedByMe, $blockedMe))));
    }
}
