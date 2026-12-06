<?php

namespace App\Domains\Match\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerMatchRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'player_id',
        'match_request_id',
        'type',
        'position',
        'status',
        'message',
        'invited_by',
        'expires_at',
        'viewed_at',
        'responded_at',
        'cancelled_at',
        'reminder_count',
        'last_reminded_at',
        'dispatch_status',
    ];

    protected function casts(): array
    {
        return [
            'player_id' => 'integer',
            'match_request_id' => 'integer',
            'invited_by' => 'integer',
            'expires_at' => 'datetime',
            'viewed_at' => 'datetime',
            'responded_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'last_reminded_at' => 'datetime',
            'reminder_count' => 'integer',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player_id');
    }

    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    public function matchRequest(): BelongsTo
    {
        return $this->belongsTo(MatchRequest::class, 'match_request_id');
    }
}
