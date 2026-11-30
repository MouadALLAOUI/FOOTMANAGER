<?php

namespace App\Http\Controllers\Public;

use App\Domains\Competition\Enums\RoundStage;
use App\Domains\Competition\Models\Fixture;
use App\Domains\Match\Enums\MatchEventType;
use App\Domains\Match\Enums\MatchPunishment;
use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Match\Models\MatchLineup;
use App\Domains\Player\Models\Player;
use App\Domains\Player\Services\PlayerCareerTotals;
use App\Domains\Shared\Base\Controller;
use App\Domains\Team\Models\TeamMatchPlayer;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentSquadMember;
use App\Domains\Tournament\Models\TournamentTeam;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PlayerProfileController extends Controller
{
    public function show(Request $request, mixed $player): JsonResponse
    {
        // Links carry the name after the id ("12-ahmed-ali"); the id is what identifies the player.
        if (is_string($player) && preg_match('/^(\d+)(?:-|$)/', $player, $matches)) {
            $player = (int) $matches[1];
        }

        $playerModel = $player instanceof Player
            ? $player
            : (is_numeric($player)
                ? Player::query()->find((int) $player)
                : Player::query()->where('name', $player)->first());

        if (! $playerModel) {
            return response()->json([
                'message' => 'اللاعب غير موجود',
            ], 404);
        }

        $playerModel->load(['team', 'user', 'playerProfile']);
        $profile = $playerModel->playerProfile;

        // Goals, assists and matches: shared with the star of the week so both show the same career numbers.
        $career = PlayerCareerTotals::for($playerModel);
        $totalGoals = $career["goals"];
        $totalAssists = $career["assists"];
        $totalMatchesPlayed = $career["matches_played"];

        // 3. Disciplinary Cards
        $yellowCards = MatchEvent::query()
            ->where('player_id', $playerModel->id)
            ->where(function ($q) {
                $q->where('type', MatchEventType::YellowCard)
                    ->orWhere(fn ($sq) => $sq->where('type', MatchEventType::Foul)->where('punishment', MatchPunishment::Yellow));
            })
            ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
            ->count();

        $redCards = MatchEvent::query()
            ->where('player_id', $playerModel->id)
            ->where(function ($q) {
                $q->whereIn('type', [MatchEventType::RedCard, MatchEventType::SecondYellow])
                    ->orWhere(fn ($sq) => $sq->where('type', MatchEventType::Foul)->whereIn('punishment', [MatchPunishment::Red, MatchPunishment::SecondYellow]));
            })
            ->whereHas('match', fn ($q) => $q->whereNotIn('status', [MatchStatus::Cancelled]))
            ->count();

        // 5. Tournaments Participation & Active Tournaments
        $squadTournamentIds = TournamentSquadMember::query()
            ->where('player_id', $playerModel->id)
            ->pluck('tournament_id');

        $teamTournamentIds = $playerModel->team_id
            ? TournamentTeam::query()
                ->where('team_id', $playerModel->team_id)
                ->whereIn('status', [TournamentTeam::STATUS_REGISTERED, TournamentTeam::STATUS_PENDING])
                ->pluck('tournament_id')
            : collect();

        $allTournamentIds = $squadTournamentIds->merge($teamTournamentIds)->unique()->values();
        $tournamentsCount = $allTournamentIds->count();

        $currentTournaments = Tournament::query()
            ->whereIn('id', $allTournamentIds)
            ->whereIn('status', [
                Tournament::STATUS_OPEN_FOR_REGISTRATION,
                Tournament::STATUS_REGISTRATION_CLOSED,
                Tournament::STATUS_IN_PROGRESS,
            ])
            ->get()
            ->map(function (Tournament $t) use ($playerModel) {
                $logoUrl = null;
                if ($t->logo_path) {
                    $logoUrl = str_starts_with($t->logo_path, 'http')
                        ? $t->logo_path
                        : Storage::disk('public')->url($t->logo_path);
                }

                return [
                    'id' => $t->id,
                    'name' => $t->name,
                    'slug' => $t->slug,
                    'status' => $t->status,
                    'location' => $t->location,
                    'logo_url' => $logoUrl,
                    'tournament_format' => $t->tournament_format,
                    'team_name' => $playerModel->team?->name,
                    'team_logo_url' => $playerModel->team?->logo_url,
                ];
            });

        // Tournaments won: a final played by the player's current team and won by it, counted per tournament.
        $tournamentsWon = $playerModel->team_id
            ? Fixture::query()
                ->whereHas('round', fn ($q) => $q->where('stage', RoundStage::Final->value))
                ->whereHas('match', fn ($q) => $q
                    ->where('status', MatchStatus::Finished)
                    ->where('winner_team_id', $playerModel->team_id))
                ->distinct()
                ->pluck('competition_id')
                ->filter()
                ->count()
            : 0;

        $goalsPerMatch = $totalMatchesPlayed > 0 ? round($totalGoals / $totalMatchesPlayed, 2) : 0.0;

        $viewer = $request->user('sanctum');
        $isOwner = $viewer !== null && $viewer->id === $playerModel->user_id;

        $avatarUrl = $playerModel->photo_url ?? $profile?->photo_url ?? $playerModel->user?->avatar_url;

        return response()->json([
            'player' => [
                'id' => $playerModel->id,
                'name' => $playerModel->name,
                'position' => $playerModel->position,
                'preferred_position' => $playerModel->preferred_position,
                'number' => $playerModel->number,
                'role' => $playerModel->role,
                'is_essential' => (bool) $playerModel->is_essential,
                'status' => $playerModel->status,
                'preferred_foot' => $playerModel->preferred_foot,
                'height_cm' => $playerModel->height_cm,
                'weight_kg' => $playerModel->weight_kg,
                'joined_at' => $playerModel->joined_at,
                'avatar_url' => $avatarUrl,
                'age' => $profile?->age,
                'skill_level' => $profile?->skill_level,
                'preferred_formats' => $profile?->preferred_formats ?? [],
                'team' => $playerModel->team ? [
                    'id' => $playerModel->team->id,
                    'name' => $playerModel->team->name,
                    'city' => $playerModel->team->city,
                    'category' => $playerModel->team->category,
                    'logo_url' => $playerModel->team->logo_url,
                ] : null,
            ],
            'stats' => [
                'goals' => $totalGoals,
                'tournaments_count' => $tournamentsCount,
                'matches_played' => $totalMatchesPlayed,
                'assists' => $totalAssists,
                'yellow_cards' => $yellowCards,
                'red_cards' => $redCards,
                'tournaments_won' => $tournamentsWon,
                'goals_per_match' => $goalsPerMatch,
            ],
            'current_tournaments' => $currentTournaments,
            'is_owner' => $isOwner,
        ]);
    }
}
