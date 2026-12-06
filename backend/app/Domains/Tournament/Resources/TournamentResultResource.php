<?php

namespace App\Domains\Tournament\Resources;

use App\Domains\Competition\Models\Fixture;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Tournament\Models\Tournament;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Fixture */
class TournamentResultResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $match = $this->match;

        return [
            'id' => $this->id,
            'match_id' => $this->match_id,
            'matchday' => $this->matchday,
            'status' => $this->status?->value,
            'scheduled_at' => $this->scheduled_at?->toDateTimeString(),
            'round' => $this->whenLoaded('round', fn () => $this->round ? [
                'id' => $this->round->id,
                'name' => $this->round->name,
                'stage' => $this->round->stage?->value,
            ] : null),
            'group' => $this->whenLoaded('group', fn () => $this->group ? [
                'id' => $this->group->id,
                'name' => $this->group->name,
            ] : null),
            'home_team' => $this->whenLoaded('homeTeam', fn () => $this->homeTeam ? [
                'id' => $this->homeTeam->id,
                'name' => $this->homeTeam->name,
                'logo_url' => $this->homeTeam->logo_url,
                'status' => $this->teamTournamentStatus($this->home_team_id),
            ] : null),
            'away_team' => $this->whenLoaded('awayTeam', fn () => $this->awayTeam ? [
                'id' => $this->awayTeam->id,
                'name' => $this->awayTeam->name,
                'logo_url' => $this->awayTeam->logo_url,
                'status' => $this->teamTournamentStatus($this->away_team_id),
            ] : null),
            'match' => $match ? [
                'id' => $match->id,
                'status' => $match->status?->value,
                'current_period' => $match->current_period,
                'current_half' => $match->currentHalf(),
                'current_minute' => $match->current_minute,
                'home_score' => $match->home_score,
                'away_score' => $match->away_score,
                'home_penalties' => $match->home_penalties,
                'away_penalties' => $match->away_penalties,
                'extra_time' => (bool) $match->extra_time,
                'notes' => $match->notes,
                'winner_team_id' => $match->winner_team_id,
                'match_duration_minutes' => (int) $match->match_duration_minutes,
                'half_duration_minutes' => $this->tournament()?->halfDurationMinutes(),
                'first_half_extra_minutes' => $match->first_half_added_minutes ?? $this->tournament()?->first_half_extra_minutes ?? 0,
                'second_half_extra_minutes' => $match->second_half_added_minutes ?? $this->tournament()?->second_half_extra_minutes ?? 0,
                'started_at' => $match->started_at?->toIso8601String(),
                'kicked_off_at' => $match->kicked_off_at?->toIso8601String(),
                'second_half_started_at' => $match->second_half_started_at?->toIso8601String(),
                'clock_paused_at' => $match->clock_paused_at?->toIso8601String(),
                'ended_at' => $match->ended_at?->toIso8601String(),
                'referees' => $match->referees->map(fn ($row) => [
                    'role' => $row->role,
                    'referee_id' => $row->referee_id,
                    'name' => $row->referee?->name,
                ])->values(),
                'events' => $match->events->map(fn (MatchEvent $event) => [
                    'id' => $event->id,
                    'type' => $event->type?->value,
                    'icon' => $event->type?->icon(),
                    'punishment' => $event->punishment?->value,
                    'minute' => $event->minute,
                    'added_time' => $event->added_time,
                    'half' => $event->half,
                    'period' => $event->period,
                    'description' => $event->description,
                    'metadata' => $event->metadata,
                    'team' => $event->team ? [
                        'id' => $event->team->id,
                        'name' => $event->team->name,
                    ] : null,
                    'player' => $event->player ? [
                        'id' => $event->player->id,
                        'name' => $event->player->name,
                        'number' => $event->player->number,
                    ] : null,
                    'assist_player' => $event->assistPlayer ? [
                        'id' => $event->assistPlayer->id,
                        'name' => $event->assistPlayer->name,
                        'number' => $event->assistPlayer->number,
                    ] : null,
                ])->values(),
                'statistics' => $match->statistics->map(fn ($statistic) => [
                    'team_id' => $statistic->team_id,
                    'possession' => $statistic->possession,
                    'shots' => $statistic->shots,
                    'shots_on_target' => $statistic->shots_on_target,
                    'corners' => $statistic->corners,
                    'fouls' => $statistic->fouls,
                    'offsides' => $statistic->offsides,
                    'saves' => $statistic->saves,
                    'passes' => $statistic->passes,
                    'pass_accuracy' => $statistic->pass_accuracy,
                    'expected_goals' => $statistic->expected_goals,
                ])->values(),
                'player_of_the_match' => $match->performances->firstWhere('mvp', true) ? [
                    'player_id' => $match->performances->firstWhere('mvp', true)->player_id,
                    'team_id' => $match->performances->firstWhere('mvp', true)->team_id,
                    'name' => $match->performances->firstWhere('mvp', true)->player?->name,
                    'number' => $match->performances->firstWhere('mvp', true)->player?->number,
                ] : null,
                'audits' => $match->audits->map(fn ($audit) => [
                    'id' => $audit->id,
                    'action' => $audit->action,
                    'description' => $audit->description,
                    'changes' => $audit->changes,
                    'user' => $audit->user ? [
                        'id' => $audit->user->id,
                        'name' => $audit->user->name,
                    ] : null,
                    'created_at' => $audit->created_at?->toIso8601String(),
                ])->values(),
            ] : null,
            'suspended_players' => $this->additional['suspended_players'] ?? [],
        ];
    }

    private ?Tournament $resolvedTournament = null;

    private function tournament(): ?Tournament
    {
        if ($this->resolvedTournament !== null) {
            return $this->resolvedTournament;
        }

        if (! $this->competition_id || ! $this->season_id) {
            return null;
        }

        return $this->resolvedTournament = Tournament::query()
            ->where('competition_id', $this->competition_id)
            ->where('season_id', $this->season_id)
            ->first();
    }

    private function teamTournamentStatus(?int $teamId): ?string
    {
        if (! $teamId || ! $this->tournament()) {
            return null;
        }

        static $cache = [];
        $key = "{$this->tournament()->id}_{$teamId}";

        if (! array_key_exists($key, $cache)) {
            $tt = \App\Domains\Tournament\Models\TournamentTeam::query()
                ->where('tournament_id', $this->tournament()->id)
                ->where('team_id', $teamId)
                ->first(['status']);
            $cache[$key] = $tt?->status;
        }

        return $cache[$key];
    }
}
