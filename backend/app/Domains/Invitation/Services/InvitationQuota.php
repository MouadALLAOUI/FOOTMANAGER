<?php

namespace App\Domains\Invitation\Services;

use App\Domains\Invitation\Models\TournamentInvitation;
use App\Domains\Match\Models\PlayerMatchRequest;

/** One daily budget per sender, shared by player call-ups and tournament invitations. */
class InvitationQuota
{
    // shortcut: a reopened (previously cancelled) invitation is not counted again; count sends in an audit table if abuse shows up.
    public static function sentInLastDay(int $senderId): int
    {
        $since = now()->subDay();

        return PlayerMatchRequest::query()
            ->where('invited_by', $senderId)
            ->where('type', 'invite')
            ->where('created_at', '>=', $since)
            ->count()
            + TournamentInvitation::query()
                ->where('sender_id', $senderId)
                ->where('created_at', '>=', $since)
                ->count();
    }
}
