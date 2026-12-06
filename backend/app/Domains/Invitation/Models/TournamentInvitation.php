<?php

namespace App\Domains\Invitation\Models;

use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TournamentInvitation extends Model
{
    public const STATUS_SENT = 'sent';

    public const STATUS_ACCEPTED = 'accepted';

    public const STATUS_DECLINED = 'declined';

    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'tournament_id',
        'team_id',
        'recipient_id',
        'sender_id',
        'message',
        'status',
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
            'tournament_id' => 'integer',
            'team_id' => 'integer',
            'recipient_id' => 'integer',
            'sender_id' => 'integer',
            'reminder_count' => 'integer',
            'expires_at' => 'datetime',
            'viewed_at' => 'datetime',
            'responded_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'last_reminded_at' => 'datetime',
        ];
    }

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
