<?php

namespace App\Http\Controllers\Public;

use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Player\Models\Player;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;

class PlayerOfTheWeekController extends Controller
{
    private const WINDOW_DAYS = 7;

    /**
     * Star of the week: the best attacking player in finished matches of the last 7 days.
     * Score = goals x 3 + assists x 2. Returns null when nobody scored or assisted.
     */
    public function show(): JsonResponse
    {
        $since = now()->subDays(self::WINDOW_DAYS);

        $matchIds = FootballMatch::query()
            ->where('status', MatchStatus::Finished)
            ->where('ended_at', '>=', $since)
            ->pluck('id');

        if ($matchIds->isEmpty()) {
            return response()->json(['data' => null]);
        }

        $goals = MatchEvent::query()
            ->whereIn('match_id', $matchIds)
            ->whereIn('type', ['goal', 'penalty_goal'])
            ->whereNotNull('player_id')
            ->selectRaw('player_id, COUNT(*) as total')
            ->groupBy('player_id')
            ->pluck('total', 'player_id');

        $assists = MatchEvent::query()
            ->whereIn('match_id', $matchIds)
            ->whereIn('type', ['goal', 'penalty_goal'])
            ->whereNotNull('assist_player_id')
            ->selectRaw('assist_player_id, COUNT(*) as total')
            ->groupBy('assist_player_id')
            ->pluck('total', 'assist_player_id');

        $scores = collect($goals->keys())->merge($assists->keys())->unique()
            ->mapWithKeys(fn ($id) => [(int) $id => ((int) ($goals[$id] ?? 0)) * 3 + ((int) ($assists[$id] ?? 0)) * 2]);

        $topId = $scores->sortDesc()->keys()->first();

        if ($topId === null || $scores[$topId] <= 0) {
            return response()->json(['data' => null]);
        }

        $player = Player::query()->with('team:id,name,logo_path')->find($topId);

        if (! $player) {
            return response()->json(['data' => null]);
        }

        $teamId = $player->team_id;
        $matchesPlayed = $teamId
            ? FootballMatch::query()
                ->whereIn('id', $matchIds)
                ->where(fn ($q) => $q->where('home_team_id', $teamId)->orWhere('away_team_id', $teamId))
                ->count()
            : 0;

        return response()->json(['data' => [
            'id' => $player->id,
            'name' => $player->name,
            'matches_played' => $matchesPlayed,
            'position' => $player->position,
            'photo_url' => $player->photo_url,
            'team' => $player->team ? ['id' => $player->team->id, 'name' => $player->team->name, 'logo_url' => $player->team->logo_url] : null,
            'goals' => (int) ($goals[$topId] ?? 0),
            'assists' => (int) ($assists[$topId] ?? 0),
            'score' => $scores[$topId],
            'window_days' => self::WINDOW_DAYS,
        ]]);
    }
}
