<?php

namespace App\Domains\Match\Models;

use App\Domains\Shared\Base\Model;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MatchVote extends Model
{
    public const SIDE_HOME = 'home';

    public const SIDE_AWAY = 'away';

    protected $fillable = ['match_id', 'user_id', 'side'];

    public function match(): BelongsTo
    {
        return $this->belongsTo(FootballMatch::class, 'match_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
