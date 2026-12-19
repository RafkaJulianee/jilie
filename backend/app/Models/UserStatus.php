<?php

namespace App\Models;

use App\Enums\MatchingScope;
use App\Enums\PresenceStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserStatus extends Model
{
    use HasFactory;

    public const CREATED_AT = null;

    protected $table = 'user_status';

    protected $fillable = [
        'user_id',
        'status',
        'active_scope',
        'socket_id',
        'current_session_id',
        'last_seen_at',
        'updated_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => PresenceStatus::class,
            'active_scope' => MatchingScope::class,
            'last_seen_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function currentSession(): BelongsTo
    {
        return $this->belongsTo(VideoSession::class, 'current_session_id');
    }
}
