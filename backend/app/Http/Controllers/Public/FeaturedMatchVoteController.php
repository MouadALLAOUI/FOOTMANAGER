<?php

namespace App\Http\Controllers\Public;

use App\Domains\Competition\Models\Fixture;
use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\MatchVote;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeaturedMatchVoteController extends Controller
{
    /** The next scheduled tournament match, with the fans' support split. Only totals are shown. */
    public function show(Request $request): JsonResponse
    {
        $fixture = Fixture::query()
            ->with(['match.stadium', 'homeTeam:id,name,logo_path', 'awayTeam:id,name,logo_path'])
            ->whereNotNull('match_id')
            ->where('scheduled_at', '>', now())
            ->whereHas('match', fn ($q) => $q->where('status', MatchStatus::Scheduled))
            ->orderBy('scheduled_at')
            ->first();

        if (! $fixture) {
            return response()->json(['data' => null]);
        }

        $matchId = $fixture->match_id;
        $home = MatchVote::query()->where('match_id', $matchId)->where('side', MatchVote::SIDE_HOME)->count();
        $away = MatchVote::query()->where('match_id', $matchId)->where('side', MatchVote::SIDE_AWAY)->count();
        $total = $home + $away;
        $viewer = $request->user('sanctum');
        $mine = $viewer ? MatchVote::query()->where('match_id', $matchId)->where('user_id', $viewer->id)->value('side') : null;

        return response()->json(['data' => [
            'match_id' => $matchId,
            'scheduled_at' => $fixture->scheduled_at?->toIso8601String(),
            'home' => ['id' => $fixture->homeTeam?->id, 'name' => $fixture->homeTeam?->name, 'votes' => $home],
            'away' => ['id' => $fixture->awayTeam?->id, 'name' => $fixture->awayTeam?->name, 'votes' => $away],
            'total_votes' => $total,
            'home_percent' => $total > 0 ? (int) round($home * 100 / $total) : 50,
            'stadium' => $fixture->match?->stadium?->name,
            'my_vote' => $mine,
        ]]);
    }

    /** One vote per user; a user may change their side until the match starts. */
    public function vote(Request $request, FootballMatch $match): JsonResponse
    {
        $data = $request->validate(['side' => ['required', 'in:home,away']]);

        if ($match->status !== MatchStatus::Scheduled) {
            return response()->json(['message' => 'التصويت متاح قبل بداية المباراة فقط.'], 422);
        }

        MatchVote::query()->updateOrCreate(
            ['match_id' => $match->id, 'user_id' => $request->user()->id],
            ['side' => $data['side']],
        );

        return response()->json(['message' => 'تم تسجيل تشجيعك.']);
    }
}
