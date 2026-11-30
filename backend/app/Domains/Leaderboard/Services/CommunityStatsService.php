<?php

namespace App\Domains\Leaderboard\Services;

use App\Domains\Leaderboard\Queries\StatsQuery;
use App\Domains\Match\Queries\LiveMatchQuery;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentSquadMember;
use Illuminate\Support\Facades\Cache;

class CommunityStatsService
{
    public function stats(): array
    {
        return Cache::remember('api.v1.stats', now()->addMinutes(10), function () {
            $now = now();

            return [
                'total_teams' => StatsQuery::teams()->count(),
                'total_tournaments' => Tournament::query()->whereNull('hidden_at')->count(),
                'total_players' => StatsQuery::players()->count(),
                'tournament_players' => TournamentSquadMember::query()
                    ->whereHas('tournament', fn ($q) => $q->whereNull('hidden_at'))
                    ->whereHas('player')
                    ->distinct('player_id')
                    ->count('player_id'),
                'total_stadiums' => StatsQuery::stadiums()->count(),
                'total_matches' => StatsQuery::matches()->where('status', 'completed')->count(),
                'upcoming_matches' => StatsQuery::matches()
                    ->where('status', 'open')
                    ->where('match_datetime', '>', $now)
                    ->count(),
                'live_matches' => LiveMatchQuery::base()->count(),
                'total_bookings' => StatsQuery::bookings()->where('status', 'approved')->count(),
                'updated_at' => $now->toIso8601String(),
            ];
        });
    }
}
