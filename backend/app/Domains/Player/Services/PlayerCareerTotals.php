<?php

namespace App\Domains\Player\Services;

use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Match\Models\MatchLineup;
use App\Domains\Player\Models\Player;
use App\Domains\Team\Models\TeamMatchPlayer;
use App\Domains\Match\Enums\MatchEventType;

// Career goals, assists and matches for one player, counted the same way everywhere (profile and star of the week).
class PlayerCareerTotals
{
    /** @return array{goals: int, assists: int, matches_played: int} */
    public static function for(Player $player): array
    {
        $tournamentGoals = MatchEvent::query()
            ->where('player_id', $player->id)
            ->whereIn('type', [MatchEventType::Goal, MatchEventType::PenaltyGoal])
            ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
            ->count();

        $friendlyGoals = (int) TeamMatchPlayer::query()
            ->where('player_id', $player->id)
            ->whereHas('matchRequest', fn ($q) => $q->whereNotIn('status', ['cancelled', 'rejected']))
            ->sum('goals');

        $tournamentAssists = MatchEvent::query()
            ->where(function ($q) use ($player) {
                $q->where('assist_player_id', $player->id)
                    ->orWhere(function ($sq) use ($player) {
                        $sq->where('player_id', $player->id)
                            ->where('type', MatchEventType::Assist);
                    });
            })
            ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
            ->count();

        $friendlyAssists = (int) TeamMatchPlayer::query()
            ->where('player_id', $player->id)
            ->whereHas('matchRequest', fn ($q) => $q->whereNotIn('status', ['cancelled', 'rejected']))
            ->sum('assists');

        $tournamentMatchIds = MatchLineup::query()
            ->where('player_id', $player->id)
            ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
            ->pluck('match_id')
            ->merge(
                MatchEvent::query()
                    ->where('player_id', $player->id)
                    ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
                    ->pluck('match_id'),
            )
            ->filter()
            ->unique()
            ->count();

        $friendlyMatches = TeamMatchPlayer::query()
            ->where('player_id', $player->id)
            ->where('played', true)
            ->whereHas('matchRequest', fn ($q) => $q->whereNotIn('status', ['cancelled', 'rejected']))
            ->distinct('match_request_id')
            ->count('match_request_id');

        return [
            'goals' => $tournamentGoals + $friendlyGoals,
            'assists' => $tournamentAssists + $friendlyAssists,
            'matches_played' => $tournamentMatchIds + $friendlyMatches,
        ];
    }
}
