<?php

namespace App\Domains\Tournament\Services;

use App\Domains\Competition\Enums\FixtureStatus;
use App\Domains\Competition\Enums\RoundStage;
use App\Domains\Competition\Models\Fixture;
use App\Domains\Competition\Models\Round;
use App\Domains\Match\Enums\MatchEventType;
use App\Domains\Match\Enums\MatchPunishment;
use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Match\Models\MatchReferee;
use App\Domains\Match\Models\MatchResultAudit;
use App\Domains\Match\Models\MatchStatistic;
use App\Domains\Match\Models\PlayerMatchPerformance;
use App\Domains\Player\Models\Player;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Team\Services\TeamStatisticsSyncService;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use Illuminate\Support\Facades\DB;

class TournamentResultService
{
    public function __construct(
        private readonly TournamentBracketService $bracket,
        private readonly TournamentStandingsService $standings,
        private readonly TournamentSetupService $setup,
        private readonly TournamentSuspensionService $suspensions,
        private readonly TournamentTerrainBookingService $bookings,
        private readonly TournamentFoulRuleService $foulRules,
        private readonly ?TeamStatisticsSyncService $teamStatsSync = null,
    ) {}

    private function getTeamStatsSync(): TeamStatisticsSyncService
    {
        return $this->teamStatsSync ?? app(TeamStatisticsSyncService::class);
    }

    /**
     * @param  array{
     *     home_score: int,
     *     away_score: int,
     *     home_penalties?: int|null,
     *     away_penalties?: int|null,
     *     extra_time?: bool|null,
     *     notes?: string|null,
     *     scorers?: array<int, array<string, mixed>>,
     *     cards?: array<int, array<string, mixed>>,
     *     events?: array<int, array<string, mixed>>|null,
     *     statistics?: array<int, array<string, mixed>>|null,
     *     player_of_the_match?: int|null,
     *     force?: bool|null,
     * }  $data
     */
    public function enterResult(Fixture $fixture, array $data, ?int $userId = null): Fixture
    {
        return DB::transaction(function () use ($fixture, $data, $userId) {
            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن تعديل النتائج بعد انتهاء البطولة');
            }

            // Block normal score entry if either team is withdrawn or disqualified
            $disciplinedTeamExists = TournamentTeam::query()
                ->where('tournament_id', $tournament->id)
                ->whereIn('team_id', array_filter([(int) $fixture->home_team_id, (int) $fixture->away_team_id]))
                ->whereIn('status', [TournamentTeam::STATUS_WITHDRAWN, TournamentTeam::STATUS_DISQUALIFIED])
                ->exists();

            if ($disciplinedTeamExists && empty($data['force_disciplined'])) {
                throw new DomainException('أحد فريقي المباراة في حالة طرد أو انسحاب — استخدم زر إعطاء النقاط الاعتبارية للفريق الخصم');
            }

            $match = $fixture->match;

            if ($match) {
                $this->assertMatchEditable($match);
            }

            $this->assertRoundUnlocked($fixture, $tournament);

            $isKnockout = $this->isKnockout($fixture);
            $homeScore = (int) $data['home_score'];
            $awayScore = (int) $data['away_score'];
            $winner = $this->resolveWinner($fixture, $homeScore, $awayScore, $data);

            if (! $match) {
                $match = FootballMatch::create([
                    'competition_id' => $fixture->competition_id,
                    'season_id' => $fixture->season_id,
                    'round_id' => $fixture->round_id,
                    'group_id' => $fixture->group_id,
                    'home_team_id' => $fixture->home_team_id,
                    'away_team_id' => $fixture->away_team_id,
                    'stadium_id' => $fixture->stadium_id,
                    'status' => MatchStatus::Finished,
                    'current_period' => 'full_time',
                    'current_minute' => (int) ($data['current_minute'] ?? 90),
                    'home_penalties' => isset($data['home_penalties']) ? (int) $data['home_penalties'] : null,
                    'away_penalties' => isset($data['away_penalties']) ? (int) $data['away_penalties'] : null,
                    'extra_time' => isset($data['extra_time']) ? (bool) $data['extra_time'] : false,
                    'notes' => $data['notes'] ?? null,
                    'created_by' => $userId,
                ]);

                $fixture->forceFill(['match_id' => $match->id])->save();
            }

            if (isset($data['events'])) {
                $data['events'] = $this->normalizeCardTypes($data['events']);
                $allowForce = (bool) ($data['force'] ?? $data['force_disciplinary'] ?? false);
                $this->assertNoSuspendedPlayers($fixture, $data['events'], $allowForce);
            }

            $this->replaceResultEvents($match, $data, $userId);

            if (isset($data['events'])) {
                $this->recomputeScore($match);

                $this->foulRules->reconcile($tournament, $match);

                if (! ($data['force'] ?? false)
                    && ((int) $match->home_score !== $homeScore || (int) $match->away_score !== $awayScore)) {
                    throw new DomainException('النتيجة لا تتطابق مع أحداث المباراة المسجلة');
                }

                // When events are provided and validation passes, use event-derived scores
                $homeScore = (int) $match->home_score;
                $awayScore = (int) $match->away_score;
                $winner = $this->resolveWinner($fixture, $homeScore, $awayScore, $data);
            }

            $this->syncStats($match, $data);
            $this->syncPlayerOfTheMatch($match, $data);
            $this->syncReferees($match, $data);

            $match->forceFill([
                'home_score' => $homeScore,
                'away_score' => $awayScore,
                'home_penalties' => isset($data['home_penalties']) ? (int) $data['home_penalties'] : $match->home_penalties,
                'away_penalties' => isset($data['away_penalties']) ? (int) $data['away_penalties'] : $match->away_penalties,
                'extra_time' => isset($data['extra_time']) ? (bool) $data['extra_time'] : $match->extra_time,
                'notes' => $data['notes'] ?? $match->notes,
                'current_minute' => (int) ($match->current_minute ?? ($match->match_duration_minutes ?: 90)),
                'winner_team_id' => $winner,
                'status' => MatchStatus::Finished,
                'current_period' => 'full_time',
                'ended_at' => now(),
            ])->save();

            $fixture->forceFill(['status' => FixtureStatus::Played])->save();

            if ($isKnockout) {
                $this->bracket->progress($fixture, $tournament);

                if ($fixture->round?->stage === RoundStage::Final) {
                    $this->crownChampion($tournament, $winner);
                }
            } else {
                $this->standings->rebuildGroup($tournament, $fixture->group_id);
                $this->setup->ensureKnockoutRoundsWhenReady($tournament, $tournament->season);
            }

            $this->getTeamStatsSync()->syncForMatch($match);

            $this->audit($match, $fixture, 'result_created', $userId, [
                'status' => MatchStatus::Finished->value,
                'home_score' => $homeScore,
                'away_score' => $awayScore,
                'home_penalties' => $match->home_penalties,
                'away_penalties' => $match->away_penalties,
                'extra_time' => (bool) $match->extra_time,
            ]);

            return $fixture->fresh(['round', 'group', 'homeTeam', 'awayTeam', 'match']);
        });
    }

    public function undoResult(Fixture $fixture): Fixture
    {
        throw new DomainException('لا يمكن التراجع عن نتيجة مباراة مسجلة');
    }

    /**
     * Load a fixture together with its full result detail for the committee modal.
     */
    public function resultDetail(Fixture $fixture): Fixture
    {
        $fixture->load([
            'round',
            'group',
            'homeTeam',
            'awayTeam',
            'stadium',
            'match' => fn ($query) => $query->with([
                'events' => fn ($query) => $query->with(['team', 'player', 'assistPlayer'])->orderBy('minute')->orderBy('id'),
                'referees',
            ]),
        ]);

        if ($fixture->match) {
            $fixture->match->setRelation('statistics', MatchStatistic::query()->where('match_id', $fixture->match_id)->get());
            $fixture->match->setRelation('performances', PlayerMatchPerformance::query()->where('match_id', $fixture->match_id)->get());
            $fixture->match->setRelation('audits', MatchResultAudit::query()->where('match_id', $fixture->match_id)->with('user:id,name')->latest()->get());
        }

        return $fixture;
    }

    /**
     * Full control save path used by the committee modal. Creates the match when
     * missing, replaces the whole event timeline when `events` is provided, and
     * re-runs standings/bracket propagation when the match is finished.
     *
     * @param  array{
     *     home_score?: int,
     *     away_score?: int,
     *     home_penalties?: int|null,
     *     away_penalties?: int|null,
     *     extra_time?: bool|null,
     *     notes?: string|null,
     *     status?: string|null,
     *     current_period?: string|null,
     *     events?: array<int, array<string, mixed>>|null,
     *     statistics?: array<int, array<string, mixed>>|null,
     *     player_of_the_match?: int|null,
     *     force?: bool|null,
     * }  $data
     */
    public function updateResult(Fixture $fixture, array $data, ?int $userId = null): Fixture
    {
        return DB::transaction(function () use ($fixture, $data, $userId) {
            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن تعديل النتائج بعد انتهاء البطولة');
            }

            // Block normal score entry if either team is withdrawn or disqualified
            $disciplinedTeamExists = TournamentTeam::query()
                ->where('tournament_id', $tournament->id)
                ->whereIn('team_id', array_filter([(int) $fixture->home_team_id, (int) $fixture->away_team_id]))
                ->whereIn('status', [TournamentTeam::STATUS_WITHDRAWN, TournamentTeam::STATUS_DISQUALIFIED])
                ->exists();

            if ($disciplinedTeamExists && empty($data['force_disciplined'])) {
                throw new DomainException('أحد فريقي المباراة في حالة طرد أو انسحاب — استخدم زر إعطاء النقاط الاعتبارية للفريق الخصم');
            }

            $match = $fixture->match;
            $isNew = ! $match;

            if ($isNew) {
                $this->assertRoundUnlocked($fixture, $tournament);

                $match = FootballMatch::create([
                    'competition_id' => $fixture->competition_id,
                    'season_id' => $fixture->season_id,
                    'round_id' => $fixture->round_id,
                    'group_id' => $fixture->group_id,
                    'home_team_id' => $fixture->home_team_id,
                    'away_team_id' => $fixture->away_team_id,
                    'stadium_id' => $fixture->stadium_id,
                    'status' => MatchStatus::Scheduled,
                    'current_period' => 'upcoming',
                    'current_minute' => 0,
                    'home_penalties' => isset($data['home_penalties']) ? (int) $data['home_penalties'] : null,
                    'away_penalties' => isset($data['away_penalties']) ? (int) $data['away_penalties'] : null,
                    'extra_time' => isset($data['extra_time']) ? (bool) $data['extra_time'] : false,
                    'notes' => $data['notes'] ?? null,
                    'created_by' => $userId,
                ]);

                $fixture->forceFill(['match_id' => $match->id])->save();
            } else {
                if (empty($data['force'])) {
                    $this->assertMatchEditable($match);
                }
            }

            if (array_key_exists('events', $data)) {
                $data['events'] = $this->normalizeCardTypes($data['events']);
                $allowForce = (bool) ($data['force'] ?? $data['force_disciplinary'] ?? false);
                $this->assertNoSuspendedPlayers($fixture, $data['events'], $allowForce);

                $this->replaceResultEvents($match, ['events' => $data['events']], $userId);
                $this->recomputeScore($match);
                $this->foulRules->reconcile($tournament, $match);
            }

            $homeScore = array_key_exists('home_score', $data) ? (int) $data['home_score'] : (int) $match->home_score;
            $awayScore = array_key_exists('away_score', $data) ? (int) $data['away_score'] : (int) $match->away_score;

            if (array_key_exists('events', $data) && ! ($data['force'] ?? false)
                && ($homeScore !== (int) $match->home_score || $awayScore !== (int) $match->away_score)) {
                throw new DomainException('النتيجة لا تتطابق مع أحداث المباراة المسجلة');
            }

            // When events are provided and no manual scores, use event-derived scores
            if (array_key_exists('events', $data) && ! array_key_exists('home_score', $data)) {
                $homeScore = (int) $match->home_score;
                $awayScore = (int) $match->away_score;
            }

            $status = $match->status;

            if (isset($data['status'])) {
                $parsed = MatchStatus::tryFrom((string) $data['status']);

                if (! $parsed) {
                    throw new DomainException('حالة المباراة غير صالحة');
                }

                $status = $parsed;
            } elseif (! in_array($match->status, [MatchStatus::Finished, MatchStatus::Cancelled, MatchStatus::Postponed], true)) {
                $status = MatchStatus::Finished;
            }

            $winner = null;

            if ($status === MatchStatus::Finished) {
                $winner = $this->resolveWinner($fixture, $homeScore, $awayScore, [
                    'home_penalties' => array_key_exists('home_penalties', $data) ? $data['home_penalties'] : $match->home_penalties,
                    'away_penalties' => array_key_exists('away_penalties', $data) ? $data['away_penalties'] : $match->away_penalties,
                ]);
            }

            $match->forceFill([
                'home_score' => $homeScore,
                'away_score' => $awayScore,
                'home_penalties' => array_key_exists('home_penalties', $data) ? (int) $data['home_penalties'] : $match->home_penalties,
                'away_penalties' => array_key_exists('away_penalties', $data) ? (int) $data['away_penalties'] : $match->away_penalties,
                'extra_time' => array_key_exists('extra_time', $data) ? (bool) $data['extra_time'] : $match->extra_time,
                'notes' => array_key_exists('notes', $data) ? $data['notes'] : $match->notes,
                'current_minute' => array_key_exists('current_minute', $data) && $data['current_minute'] !== null
                    ? (int) $data['current_minute']
                    : (int) ($match->current_minute ?? ($status === MatchStatus::Finished ? ($match->match_duration_minutes ?: 90) : 0)),
                'winner_team_id' => $winner,
                'status' => $status,
                'current_period' => isset($data['current_period']) ? (string) $data['current_period'] : ($status === MatchStatus::Finished ? 'full_time' : $match->current_period),
                'second_half_started_at' => $status === MatchStatus::SecondHalf && ! $match->second_half_started_at ? now() : $match->second_half_started_at,
                'clock_paused_at' => $status === $match->status ? $match->clock_paused_at : null,
                'ended_at' => $status === MatchStatus::Finished ? ($match->ended_at ?? now()) : null,
            ])->save();

            $this->syncStats($match, $data);
            $this->syncPlayerOfTheMatch($match, $data);
            $this->syncReferees($match, $data);

            if ($status === MatchStatus::Finished) {
                $fixture->forceFill(['status' => FixtureStatus::Played])->save();
                $this->applyStandings($fixture, $tournament);
            } elseif ($status === MatchStatus::Cancelled) {
                $fixture->forceFill(['status' => FixtureStatus::Cancelled])->save();
            } elseif ($status === MatchStatus::Postponed) {
                $fixture->forceFill(['status' => FixtureStatus::Postponed])->save();
            }

            if ($status === MatchStatus::Finished || $match->getOriginal('status') === MatchStatus::Finished) {
                $this->getTeamStatsSync()->syncForMatch($match);
            }

            $this->audit($match, $fixture, $isNew ? 'result_created' : 'result_updated', $userId, [
                'status' => $status->value,
                'home_score' => $homeScore,
                'away_score' => $awayScore,
                'home_penalties' => $match->home_penalties,
                'away_penalties' => $match->away_penalties,
                'extra_time' => (bool) $match->extra_time,
                'forced' => (bool) ($data['force'] ?? false),
            ]);

            $this->bracket->syncRoundStatuses($tournament);

            return $fixture->fresh(['round', 'group', 'homeTeam', 'awayTeam', 'match']);
        });
    }

    /**
     * Kick a tournament match off: transition it from "not started"
     * (scheduled / warmup) into the in-progress live state (first half) and
     * stamp the kick-off timestamps. This is the committee "بدء المباراة"
     * (Run Match) action. Finishing the match and posting live updates remain
     * separate actions and are driven through updateResult().
     */
    public function start(Fixture $fixture, int $userId): Fixture
    {
        return DB::transaction(function () use ($fixture, $userId) {
            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن بدء المباراة بعد انتهاء البطولة');
            }

            $match = $this->matchFor($fixture);

            if ($match->status->isLive() || $match->isFinished()) {
                throw new DomainException('المباراة بدأت بالفعل');
            }

            $match->current_period = 'first_half';
            $match->current_minute = $match->current_minute ?: 0;
            $match->started_at ??= now();
            $match->kicked_off_at ??= now();
            $match->status = MatchStatus::FirstHalf;
            $match->save();

            $this->audit($match, $fixture, 'match_started', $userId, [
                'status' => MatchStatus::FirstHalf->value,
            ]);

            return $fixture->fresh(['round', 'group', 'homeTeam', 'awayTeam', 'match']);
        });
    }

    /**
     * Transition a match from halftime into the second half, stamping the
     * second-half kick-off timestamp used to drive that half's live timer.
     */
    public function startSecondHalf(Fixture $fixture, int $userId): Fixture
    {
        return DB::transaction(function () use ($fixture, $userId) {
            $tournament = $this->tournamentFor($fixture);
            $match = $this->matchFor($fixture);

            if (! $match->isHalftime()) {
                throw new DomainException('لا يمكن بدء الشوط الثاني إلا بعد انتهاء الشوط الأول');
            }

            $match->current_period = 'second_half';
            $match->current_minute = $match->current_minute ?: 0;
            $match->second_half_started_at = now();
            $match->clock_paused_at = null;
            $match->status = MatchStatus::SecondHalf;
            $match->save();

            $this->audit($match, $fixture, 'second_half_started', $userId, [
                'status' => MatchStatus::SecondHalf->value,
            ]);

            return $fixture->fresh(['round', 'group', 'homeTeam', 'awayTeam', 'match']);
        });
    }

    /**
     * Stop or restart the clock of the running half, or set its added minutes.
     * Restarting moves the half's start forward by the time stood still, so every
     * reader of the start time keeps showing the right minute.
     *
     * @param  array{paused?: bool, added_minutes?: int}  $data
     */
    public function updateClock(Fixture $fixture, array $data, int $userId): Fixture
    {
        return DB::transaction(function () use ($fixture, $data, $userId) {
            $match = $fixture->match()->lockForUpdate()->first();

            $half = match ($match?->status) {
                MatchStatus::Kickoff, MatchStatus::FirstHalf => 'first',
                MatchStatus::SecondHalf => 'second',
                default => throw new DomainException('ساعة المباراة تعمل أثناء الشوط فقط'),
            };

            if (array_key_exists('paused', $data)) {
                if ($data['paused']) {
                    $match->clock_paused_at ??= now();
                } elseif ($match->clock_paused_at) {
                    $stood = (int) max(0, now()->getTimestamp() - $match->clock_paused_at->getTimestamp());
                    $column = $half === 'second' ? 'second_half_started_at' : 'kicked_off_at';
                    $match->{$column} = $match->{$column}?->copy()->addSeconds($stood);
                    $match->clock_paused_at = null;
                }
            }

            if (array_key_exists('added_minutes', $data)) {
                $match->{"{$half}_half_added_minutes"} = (int) $data['added_minutes'];
            }

            $match->save();

            $this->audit($match, $fixture, 'match_clock_updated', $userId, $data);

            return $fixture->fresh(['round', 'group', 'homeTeam', 'awayTeam', 'match']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function addEvent(Fixture $fixture, array $data, int $userId): MatchEvent
    {
        return DB::transaction(function () use ($fixture, $data, $userId) {
            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن تعديل الأحداث بعد انتهاء البطولة');
            }

            $match = $this->matchFor($fixture);
            $this->assertMatchEditable($match);

            $this->applySecondYellowConversion($fixture, $data);

            $this->assertEventPayload($fixture, $data);

            $event = MatchEvent::create($this->buildEventRecord($match->id, $data, $userId));

            $this->recomputeScore($match);
            $this->foulRules->reconcile($tournament, $match);

            if ($match->status === MatchStatus::Finished) {
                $this->refreshMatchOutcome($match, $fixture);
                $this->applyStandings($fixture, $tournament);
            }

            $this->audit($match, $fixture, 'event_added', $userId, [
                'event_id' => $event->id,
                'type' => $event->type?->value,
                'minute' => $event->minute,
            ]);

            return $event->fresh(['team', 'player', 'assistPlayer']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateEvent(Fixture $fixture, MatchEvent $event, array $data, int $userId): MatchEvent
    {
        return DB::transaction(function () use ($fixture, $event, $data, $userId) {
            $this->assertEventBelongsToMatch($fixture, $event);

            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن تعديل الأحداث بعد انتهاء البطولة');
            }

            $match = $event->match;
            $this->assertMatchEditable($match);

            $data = array_merge([
                'type' => $event->type?->value,
                'team_id' => $event->team_id,
                'player_id' => $event->player_id,
                'assist_player_id' => $event->assist_player_id,
                'minute' => $event->minute,
                'added_time' => $event->added_time,
                'half' => $event->half,
                'period' => $event->period,
                'description' => $event->description,
                'metadata' => $event->metadata,
            ], $data);

            $data = $this->applySecondYellowConversion($fixture, $data, $event->id);

            $this->assertEventPayload($fixture, $data, $event->id);

            $event->update($this->buildEventRecord($event->match_id, $data, $userId));

            $this->recomputeScore($match);
            $this->foulRules->reconcile($tournament, $match);

            if ($match->status === MatchStatus::Finished) {
                $this->refreshMatchOutcome($match, $fixture);
                $this->applyStandings($fixture, $tournament);
            }

            $this->audit($match, $fixture, 'event_updated', $userId, [
                'event_id' => $event->id,
                'type' => $event->type?->value,
                'minute' => $event->minute,
            ]);

            return $event->fresh(['team', 'player', 'assistPlayer']);
        });
    }

    /**
     * Organizer player correction on a match event.
     * Allows tournament organizer to reattribute player, assist_player, or substitution players
     * across pending, finished, and approved matches without altering score, standings, or minutes.
     * Recomputes foul rules and card records, and logs an organizer-visible audit trail.
     *
     * @param  array{player_id?: int|null, assist_player_id?: int|null}  $data
     */
    public function correctEventPlayer(Fixture $fixture, MatchEvent $event, array $data, int $organizerId): MatchEvent
    {
        return DB::transaction(function () use ($fixture, $event, $data, $organizerId) {
            $this->assertEventBelongsToMatch($fixture, $event);

            $tournament = $this->tournamentFor($fixture);


            $beforePlayerId = $event->player_id;
            $beforeAssistId = $event->assist_player_id;
            $beforePlayerName = $event->player?->name;
            $beforeAssistName = $event->assistPlayer?->name;

            $updatePayload = [];

            if (array_key_exists('player_id', $data)) {
                $newPid = $data['player_id'] !== null && $data['player_id'] !== '' ? (int) $data['player_id'] : null;
                if ($newPid) {
                    $p = Player::where('id', $newPid)->where('team_id', $event->team_id)->first();
                    if (! $p) {
                        throw new DomainException('اللاعب المختار غير موجود في هذا الفريق', 422);
                    }
                }
                $updatePayload['player_id'] = $newPid;
            }

            if (array_key_exists('assist_player_id', $data)) {
                $newAid = $data['assist_player_id'] !== null && $data['assist_player_id'] !== '' ? (int) $data['assist_player_id'] : null;
                if ($newAid) {
                    $p = Player::where('id', $newAid)->where('team_id', $event->team_id)->first();
                    if (! $p) {
                        throw new DomainException('اللاعب المساعد المختار غير موجود في هذا الفريق', 422);
                    }
                }
                $updatePayload['assist_player_id'] = $newAid;
            }

            if ($event->type === MatchEventType::Substitution) {
                // If substitution, metadata contains names of out and in
                $meta = $event->metadata ?? [];
                if (isset($updatePayload['player_id'])) {
                    $meta['out'] = Player::find($updatePayload['player_id'])?->name ?? ($updatePayload['player_id'] ? '' : null);
                }
                if (isset($updatePayload['assist_player_id'])) {
                    $meta['in'] = Player::find($updatePayload['assist_player_id'])?->name ?? ($updatePayload['assist_player_id'] ? '' : null);
                }
                $updatePayload['metadata'] = $meta;
                $outName = $meta['out'] ?? '—';
                $inName = $meta['in'] ?? '—';
                $updatePayload['description'] = "خروج: {$outName} • دخول: {$inName}";
            } elseif (isset($updatePayload['player_id'])) {
                $pName = Player::find($updatePayload['player_id'])?->name;
                if ($pName !== null) {
                    $updatePayload['description'] = $pName;
                }
            }

            $event->update($updatePayload);

            $match = $event->match;
            if ($match) {
                $this->foulRules->reconcile($tournament, $match);
            }

            $afterEvent = $event->fresh(['team', 'player', 'assistPlayer']);

            $this->audit($match, $fixture, 'event_player_corrected', $organizerId, [
                'event_id' => $event->id,
                'type' => $event->type?->value,
                'minute' => $event->minute,
                'team_id' => $event->team_id,
                'before' => [
                    'player_id' => $beforePlayerId,
                    'player_name' => $beforePlayerName,
                    'assist_player_id' => $beforeAssistId,
                    'assist_player_name' => $beforeAssistName,
                ],
                'after' => [
                    'player_id' => $afterEvent->player_id,
                    'player_name' => $afterEvent->player?->name,
                    'assist_player_id' => $afterEvent->assist_player_id,
                    'assist_player_name' => $afterEvent->assistPlayer?->name,
                ],
            ]);

            return $afterEvent;
        });
    }

    public function deleteEvent(Fixture $fixture, MatchEvent $event, int $userId): void
    {
        DB::transaction(function () use ($fixture, $event, $userId) {
            $this->assertEventBelongsToMatch($fixture, $event);

            $tournament = $this->tournamentFor($fixture);

            if (in_array($tournament->status, [Tournament::STATUS_COMPLETED, Tournament::STATUS_CANCELLED], true)) {
                throw new DomainException('لا يمكن تعديل الأحداث بعد انتهاء البطولة');
            }

            $match = $event->match;
            $this->assertMatchEditable($match);

            $event->delete();

            $this->recomputeScore($match);
            $this->foulRules->reconcile($tournament, $match);

            if ($match->status === MatchStatus::Finished) {
                $this->refreshMatchOutcome($match, $fixture);
                $this->applyStandings($fixture, $tournament);
            }

            $this->audit($match, $fixture, 'event_deleted', $userId, [
                'event_id' => $event->id,
            ]);
        });
    }

    public function isKnockout(Fixture $fixture): bool
    {
        return $fixture->round_id !== null
            && $fixture->round
            && $fixture->round->stage !== RoundStage::Group;
    }

    private function resolveWinner(Fixture $fixture, int $homeScore, int $awayScore, array $data): ?int
    {
        if ($homeScore > $awayScore) {
            return (int) $fixture->home_team_id;
        }

        if ($awayScore > $homeScore) {
            return (int) $fixture->away_team_id;
        }

        if (! $this->isKnockout($fixture)) {
            return null;
        }

        $homePenalties = (int) ($data['home_penalties'] ?? 0);
        $awayPenalties = (int) ($data['away_penalties'] ?? 0);

        if ($homePenalties === $awayPenalties) {
            throw new DomainException('المباراة انتهت بالتعادل ويجب تحديد الفائز بركلات الترجيح');
        }

        return $homePenalties > $awayPenalties ? (int) $fixture->home_team_id : (int) $fixture->away_team_id;
    }

    private function replaceResultEvents(FootballMatch $match, array $data, ?int $userId): void
    {
        if (array_key_exists('events', $data) && $data['events'] !== null) {
            MatchEvent::query()->where('match_id', $match->id)->delete();

            foreach ($data['events'] as $event) {
                MatchEvent::create($this->buildEventRecord($match->id, $event, $userId));
            }

            return;
        }

        $this->deleteResultEvents($match);

        $cardEvents = [];

        foreach ($data['scorers'] ?? [] as $scorer) {
            $type = $this->eventType($scorer['type'] ?? 'goal');

            if (! $type) {
                continue;
            }

            $cardEvents[] = [
                'team_id' => $scorer['team_id'] ?? null,
                'player_id' => $scorer['player_id'] ?? null,
                'assist_player_id' => $scorer['assist_player_id'] ?? null,
                'type' => $type->value,
                'minute' => (int) ($scorer['minute'] ?? 1),
                'half' => $scorer['half'] ?? $scorer['period'] ?? null,
                'period' => $scorer['period'] ?? null,
            ];
        }

        foreach ($data['cards'] ?? [] as $card) {
            $type = $this->eventType($card['type'] ?? 'yellow_card');

            if (! $type) {
                continue;
            }

            $cardEvents[] = [
                'team_id' => $card['team_id'] ?? null,
                'player_id' => $card['player_id'] ?? null,
                'type' => $type->value,
                'minute' => (int) ($card['minute'] ?? 1),
                'half' => $card['half'] ?? $card['period'] ?? null,
                'period' => $card['period'] ?? null,
            ];
        }

        $cardEvents = $this->normalizeCardTypes($cardEvents);

        foreach ($cardEvents as $event) {
            MatchEvent::create($this->buildEventRecord($match->id, $event, $userId));
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function buildEventRecord(int $matchId, array $data, ?int $userId): array
    {
        $type = isset($data['type']) ? MatchEventType::tryFrom((string) $data['type']) : null;

        // Capture the legacy card kind (if any) before collapsing onto foul so
        // the punishment can be derived when the payload predates the field.
        if ($type === MatchEventType::YellowCard
            || $type === MatchEventType::SecondYellow
            || $type === MatchEventType::RedCard) {
            $data['legacy_type'] ??= $type->value;
        }

        $type = $this->consolidateCardType($type);

        [$type, $punishment] = $this->punishmentFor($type, $data);

        return [
            'match_id' => $matchId,
            'team_id' => isset($data['team_id']) ? (int) $data['team_id'] : null,
            'player_id' => isset($data['player_id']) ? (int) $data['player_id'] : null,
            'assist_player_id' => isset($data['assist_player_id']) ? (int) $data['assist_player_id'] : null,
            'type' => $type ?? MatchEventType::Other,
            'punishment' => $punishment,
            'minute' => (int) ($data['minute'] ?? 1),
            'added_time' => isset($data['added_time']) ? (int) $data['added_time'] : 0,
            'half' => $this->normalizeHalf($data['half'] ?? null),
            'period' => $data['period'] ?? null,
            'description' => $data['description'] ?? null,
            'metadata' => isset($data['metadata']) && is_array($data['metadata']) ? $data['metadata'] : null,
            'icon' => ($type ?? MatchEventType::Other)->icon(),
            'created_by' => $userId,
        ];
    }

    /**
     * Collapse legacy card event types (`yellow_card`/`second_yellow`/`red_card`)
     * onto the `foul` entry point so every persisted record is a foul.
     */
    private function consolidateCardType(?MatchEventType $type): ?MatchEventType
    {
        if ($type === MatchEventType::YellowCard || $type === MatchEventType::SecondYellow || $type === MatchEventType::RedCard) {
            return MatchEventType::Foul;
        }

        return $type;
    }

    /**
     * Resolve the punishment for a (possibly consolidated) foul event. The
     * explicit `punishment` field wins; otherwise a legacy card type maps to
     * its card punishment, and a plain foul resolves to `none`.
     *
     * @return array{0: ?MatchEventType, 1: string|null}
     */
    private function punishmentFor(?MatchEventType $type, array $data): array
    {
        if ($type !== MatchEventType::Foul) {
            return [$type, isset($data['punishment']) ? (string) $data['punishment'] : null];
        }

        $explicit = $data['punishment'] ?? null;

        if ($explicit !== null && (string) $explicit !== '') {
            return [$type, (string) $explicit];
        }

        $legacy = $data['legacy_type'] ?? null;

        $punishment = match ($legacy) {
            'yellow_card' => MatchPunishment::Yellow,
            'second_yellow' => MatchPunishment::SecondYellow,
            'red_card' => MatchPunishment::Red,
            default => MatchPunishment::None,
        };

        return [$type, $punishment->value];
    }

    private function deleteResultEvents(FootballMatch $match): void
    {
        MatchEvent::query()
            ->where('match_id', $match->id)
            ->where(function ($query) {
                $query->whereIn('type', [
                    MatchEventType::Goal->value,
                    MatchEventType::OwnGoal->value,
                    MatchEventType::PenaltyGoal->value,
                    MatchEventType::Assist->value,
                    MatchEventType::YellowCard->value,
                    MatchEventType::SecondYellow->value,
                    MatchEventType::RedCard->value,
                ])->orWhere(function ($q) {
                    // Card fouls (yellow / second yellow / red / penalty).
                    $q->where('type', MatchEventType::Foul->value)
                        ->whereIn('punishment', array_map(fn (MatchPunishment $p) => $p->value, [
                            MatchPunishment::Yellow,
                            MatchPunishment::SecondYellow,
                            MatchPunishment::Red,
                            MatchPunishment::Penalty,
                        ]));
                });
            })
            ->delete();
    }

    private function eventType(string $type): ?MatchEventType
    {
        return match ($type) {
            'goal' => MatchEventType::Goal,
            'own_goal' => MatchEventType::OwnGoal,
            'penalty_goal' => MatchEventType::PenaltyGoal,
            'assist' => MatchEventType::Assist,
            'yellow_card' => MatchEventType::YellowCard,
            'second_yellow' => MatchEventType::SecondYellow,
            'red_card' => MatchEventType::RedCard,
            default => null,
        };
    }

    /**
     * Auto-convert a second yellow card for the same player (in the same
     * match) into a `second_yellow` dismissal. Input events are re-ordered
     * chronologically to decide which yellow is the "second" one.
     *
     * Two representations are handled:
     *  - the new consolidated form: `type=foul` + `punishment=yellow`;
     *  - the legacy form: `type=yellow_card`.
     *
     * @param  array<int, array<string, mixed>>  $events
     * @return array<int, array<string, mixed>>
     */
    private function normalizeCardTypes(array $events): array
    {
        if ($events === []) {
            return $events;
        }

        $indexed = [];

        foreach ($events as $index => $event) {
            $type = isset($event['type']) ? MatchEventType::tryFrom((string) $event['type']) : null;
            $punishment = isset($event['punishment']) ? (string) $event['punishment'] : null;

            $indexed[] = [
                'index' => $index,
                'event' => $event,
                'type' => $type,
                'punishment' => $punishment,
                'isYellow' => $this->isYellowCardEvent($type, $punishment),
                'minute' => (int) ($event['minute'] ?? 0),
                'added_time' => (int) ($event['added_time'] ?? 0),
            ];
        }

        usort($indexed, fn (array $a, array $b) => [$a['minute'], $a['added_time']] <=> [$b['minute'], $b['added_time']]);

        $yellowByPlayer = [];

        foreach ($indexed as &$entry) {
            $event = &$entry['event'];
            $type = $entry['type'];
            $punishment = $entry['punishment'];

            if ($entry['isYellow'] && isset($event['player_id'])) {
                $playerId = (int) $event['player_id'];

                if (isset($yellowByPlayer[$playerId])) {
                    $event['type'] = MatchEventType::Foul->value;
                    $event['punishment'] = MatchPunishment::SecondYellow->value;
                } else {
                    $yellowByPlayer[$playerId] = true;

                    // Normalize legacy yellow to the consolidated foul form.
                    if ($type === MatchEventType::YellowCard) {
                        $event['type'] = MatchEventType::Foul->value;
                        $event['punishment'] = MatchPunishment::Yellow->value;
                    }
                }
            }
        }

        unset($entry);

        usort($indexed, fn (array $a, array $b) => $a['index'] <=> $b['index']);

        return array_map(fn (array $entry) => $entry['event'], $indexed);
    }

    /**
     * Whether an event payload represents a yellow card in either the new
     * (foul + punishment) or legacy (`type` = yellow_card) form.
     */
    private function isYellowCardEvent(?MatchEventType $type, ?string $punishment): bool
    {
        if ($type === MatchEventType::YellowCard) {
            return true;
        }

        return $type === MatchEventType::Foul && $punishment === MatchPunishment::Yellow->value;
    }

    /**
     * For the single-event path: when recording a yellow card for a player
     * who already holds one in this match, save it as a second yellow.
     * Yellows are modelled as `foul` + `punishment=yellow`.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function applySecondYellowConversion(Fixture $fixture, array $data, ?int $ignoredEventId = null): array
    {
        $type = isset($data['type']) ? MatchEventType::tryFrom((string) $data['type']) : null;
        $punishment = isset($data['punishment']) ? (string) $data['punishment'] : null;

        $isYellow = $type === MatchEventType::YellowCard
            || ($type === MatchEventType::Foul && $punishment === MatchPunishment::Yellow->value);

        if (! $isYellow || ! isset($data['player_id']) || ! $fixture->match_id) {
            return $data;
        }

        $playerId = (int) $data['player_id'];

        $hasYellow = MatchEvent::query()
            ->where('match_id', $fixture->match_id)
            ->where('player_id', $playerId)
            ->where(function ($query) {
                $query->where('type', MatchEventType::YellowCard->value)
                    ->orWhere(function ($q) {
                        $q->where('type', MatchEventType::Foul->value)
                            ->where('punishment', MatchPunishment::Yellow->value);
                    });
            })
            ->when($ignoredEventId, fn ($query) => $query->where('id', '!=', $ignoredEventId))
            ->exists();

        if ($hasYellow) {
            $data['type'] = MatchEventType::Foul->value;
            $data['punishment'] = MatchPunishment::SecondYellow->value;
        }

        return $data;
    }

    /**
     * Reject an events payload that involves a player suspended for this
     * fixture (derived from card accumulation in earlier matches).
     *
     * @param  array<int, array<string, mixed>>  $events
     */
    private function assertNoSuspendedPlayers(Fixture $fixture, array $events, bool $allowForce = false): void
    {
        if ($allowForce) {
            return;
        }

        $suspendedIds = collect($this->suspensions->suspendedFor($fixture))
            ->pluck('player_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($suspendedIds === []) {
            return;
        }

        foreach ($events as $event) {
            foreach (['player_id', 'assist_player_id'] as $key) {
                $playerId = isset($event[$key]) ? (int) $event[$key] : null;

                if ($playerId !== null && $playerId > 0 && in_array($playerId, $suspendedIds, true)) {
                    throw new DomainException('لا يمكن تسجيل أحداث للاعب الموقوف في هذه المباراة');
                }
            }
        }
    }

    private function crownChampion(Tournament $tournament, int $winnerTeamId): void
    {
        $plan = $tournament->plan ?? [];
        $plan['champion_team_id'] = $winnerTeamId;

        $tournament->forceFill([
            'plan' => $plan,
            'status' => Tournament::STATUS_COMPLETED,
        ])->save();

        $this->bookings->archiveForTournament($tournament);
    }

    private function tournamentFor(Fixture $fixture): Tournament
    {
        $tournament = Tournament::query()
            ->where('competition_id', $fixture->competition_id)
            ->first();

        if (! $tournament) {
            throw new DomainException('لا يمكن إيجاد البطولة المرتبطة بهذه المباراة', 404);
        }

        return $tournament;
    }

    private function allClosed(iterable $fixtures): bool
    {
        $fixtures = collect($fixtures);

        if ($fixtures->isEmpty()) {
            return true;
        }

        $matchIds = $fixtures->pluck('match_id')->filter()->values();
        $matchStatuses = $matchIds->isNotEmpty()
            ? FootballMatch::query()->whereKey($matchIds->all())->pluck('status', 'id')
            : collect();

        foreach ($fixtures as $fixture) {
            if (in_array($fixture->status?->value, [FixtureStatus::Cancelled->value, FixtureStatus::Postponed->value], true)) {
                continue;
            }

            $status = $matchStatuses->get($fixture->match_id);
            $status = $status instanceof MatchStatus ? $status->value : $status;

            if (in_array($status, [MatchStatus::Finished->value, MatchStatus::Cancelled->value, MatchStatus::Postponed->value], true)) {
                continue;
            }

            return false;
        }

        return true;
    }

    private function assertRoundUnlocked(Fixture $fixture, Tournament $tournament): void
    {
        if ($this->isKnockout($fixture)) {
            $round = $fixture->round;

            if (! $round) {
                return;
            }

            if (! $fixture->home_team_id || ! $fixture->away_team_id) {
                throw new DomainException('لا يمكن تسجيل نتيجة مباراة إقصائية بدون تحديد الفريقين');
            }

            $firstKnockoutRoundId = Round::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->where('stage', '!=', RoundStage::Group)
                ->orderBy('order_index')
                ->value('id');

            if ($firstKnockoutRoundId && (int) $round->id === (int) $firstKnockoutRoundId) {
                if (in_array($tournament->tournament_format, ['groups_knockout', 'groups_double_round_robin_knockout'], true) && ! $this->setup->groupStageComplete($tournament)) {
                    throw new DomainException('أكمل جميع مباريات دور المجموعات قبل تسجيل نتائج الأدوار الإقصائية');
                }

                return;
            }

            if ($fixture->source_home_fixture_id && $fixture->source_away_fixture_id) {
                $sources = Fixture::query()
                    ->with('match')
                    ->whereKey([$fixture->source_home_fixture_id, $fixture->source_away_fixture_id])
                    ->get();

                foreach ($sources as $source) {
                    if (! $source->match?->winner_team_id) {
                        throw new DomainException('لا يمكن تسجيل نتيجة هذا الدور قبل انتهاء المباريات المؤهلة له');
                    }
                }

                return;
            }

            $blockingRoundIds = Round::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->where('stage', '!=', RoundStage::Group)
                ->where('order_index', '<', $round->order_index)
                ->pluck('id');

            if ($blockingRoundIds->isNotEmpty() && ! $this->allClosed(
                Fixture::query()->whereIn('round_id', $blockingRoundIds->all())->get(['id', 'match_id', 'status'])
            )) {
                throw new DomainException('أكمل جميع مباريات الدور السابق قبل تسجيل نتيجة هذا الدور');
            }

            return;
        }

        $matchday = (int) $fixture->matchday;

        if ($matchday > 1) {
            $blockingFixtures = Fixture::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->whereNotNull('group_id')
                ->where('matchday', '<', $matchday)
                ->get(['id', 'match_id', 'status']);

            if (! $this->allClosed($blockingFixtures)) {
                throw new DomainException('أكمل جميع مباريات الجولة السابقة قبل تسجيل نتيجة هذا الدور');
            }
        }
    }

    public function matchFor(Fixture $fixture): FootballMatch
    {
        if ($fixture->match) {
            return $fixture->match;
        }

        $tournament = $this->tournamentFor($fixture);

        $match = FootballMatch::create([
            'competition_id' => $fixture->competition_id,
            'season_id' => $fixture->season_id,
            'round_id' => $fixture->round_id,
            'group_id' => $fixture->group_id,
            'home_team_id' => $fixture->home_team_id,
            'away_team_id' => $fixture->away_team_id,
            'stadium_id' => $fixture->stadium_id,
            'status' => MatchStatus::Scheduled,
            'current_period' => 'upcoming',
            'match_duration_minutes' => $tournament->match_duration_minutes ?: 90,
            'current_minute' => 0,
            'created_by' => $tournament->organizer_id,
        ]);

        $fixture->forceFill(['match_id' => $match->id])->save();

        $this->bookings->createForFixture($tournament, $fixture);

        return $match;
    }

    private function recomputeScore(FootballMatch $match): void
    {
        $home = 0;
        $away = 0;

        foreach ($match->events()->get() as $event) {
            if (! $event->type?->affectsScore()) {
                continue;
            }

            if ($event->type === MatchEventType::OwnGoal) {
                if ((int) $event->team_id === (int) $match->home_team_id) {
                    $away++;
                } elseif ((int) $event->team_id === (int) $match->away_team_id) {
                    $home++;
                }

                continue;
            }

            if ((int) $event->team_id === (int) $match->home_team_id) {
                $home++;
            } elseif ((int) $event->team_id === (int) $match->away_team_id) {
                $away++;
            }
        }

        $match->forceFill([
            'home_score' => $home,
            'away_score' => $away,
        ])->save();
    }

    private function refreshMatchOutcome(FootballMatch $match, Fixture $fixture): void
    {
        $home = (int) $match->home_score;
        $away = (int) $match->away_score;

        $winner = null;

        if ($home > $away) {
            $winner = (int) $fixture->home_team_id;
        } elseif ($away > $home) {
            $winner = (int) $fixture->away_team_id;
        } else {
            $winner = $this->resolveWinner($fixture, $home, $away, [
                'home_penalties' => $match->home_penalties,
                'away_penalties' => $match->away_penalties,
            ]);
        }

        $match->forceFill(['winner_team_id' => $winner])->save();
    }

    private function applyStandings(Fixture $fixture, Tournament $tournament): void
    {
        if ($this->isKnockout($fixture)) {
            $this->bracket->progress($fixture, $tournament);

            if ($fixture->round?->stage === RoundStage::Final) {
                $winner = $fixture->match?->winner_team_id;

                if ($winner) {
                    $this->crownChampion($tournament, (int) $winner);
                }
            }

            return;
        }

        $this->standings->rebuildGroup($tournament, $fixture->group_id);
        $this->setup->ensureKnockoutRoundsWhenReady($tournament, $tournament->season);
    }

    private function syncStats(FootballMatch $match, array $data): void
    {
        if (! isset($data['statistics']) || ! is_array($data['statistics'])) {
            return;
        }

        $keys = [
            'possession',
            'shots',
            'shots_on_target',
            'corners',
            'fouls',
            'offsides',
            'saves',
            'passes',
            'pass_accuracy',
            'expected_goals',
        ];

        foreach ([(int) $match->home_team_id, (int) $match->away_team_id] as $teamId) {
            $row = collect($data['statistics'])->first(
                fn ($stat) => isset($stat['team_id']) && (int) $stat['team_id'] === $teamId,
            );

            if (! $row || ! is_array($row)) {
                MatchStatistic::query()->where('match_id', $match->id)->where('team_id', $teamId)->delete();

                continue;
            }

            $values = [];

            foreach ($keys as $key) {
                if (array_key_exists($key, $row)) {
                    $values[$key] = $row[$key];
                }
            }

            MatchStatistic::query()->updateOrCreate(
                ['match_id' => $match->id, 'team_id' => $teamId],
                $values,
            );
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function syncReferees(FootballMatch $match, array $data): void
    {
        if (! array_key_exists('referees', $data) || ! is_array($data['referees'])) {
            return;
        }

        $referees = $data['referees'];

        if ($referees === []) {
            MatchReferee::query()->where('match_id', $match->id)->delete();

            return;
        }

        $roles = ['main', 'assistant1', 'assistant2', 'fourth'];
        $payload = [];

        foreach ($referees as $entry) {
            $role = (string) ($entry['role'] ?? '');
            $refereeId = (int) ($entry['referee_id'] ?? 0);

            if (! in_array($role, $roles, true) || $refereeId < 1) {
                continue;
            }

            $payload[] = ['role' => $role, 'referee_id' => $refereeId];
        }

        if ($payload === []) {
            MatchReferee::query()->where('match_id', $match->id)->delete();

            return;
        }

        MatchReferee::query()->where('match_id', $match->id)->delete();
        MatchReferee::query()->insert(array_map(
            fn (array $row) => [
                'match_id' => $match->id,
                'referee_id' => $row['referee_id'],
                'role' => $row['role'],
                'created_at' => now(),
                'updated_at' => now(),
            ],
            $payload,
        ));
    }

    private function syncPlayerOfTheMatch(FootballMatch $match, array $data): void
    {
        $playerId = isset($data['player_of_the_match']) ? (int) $data['player_of_the_match'] : null;

        PlayerMatchPerformance::query()->where('match_id', $match->id)->update(['mvp' => false]);

        if (! $playerId) {
            return;
        }

        $performance = PlayerMatchPerformance::query()
            ->where('match_id', $match->id)
            ->where('player_id', $playerId)
            ->first();

        if (! $performance) {
            $player = Player::query()->find($playerId);

            $performance = PlayerMatchPerformance::query()->create([
                'match_id' => $match->id,
                'team_id' => $player?->team_id,
                'player_id' => $playerId,
            ]);
        }

        $performance->forceFill(['mvp' => true])->save();
    }

    /**
     * @param  array<string, mixed>  $changes
     */
    private function audit(FootballMatch $match, Fixture $fixture, string $action, ?int $userId, array $changes = []): void
    {
        MatchResultAudit::query()->create([
            'match_id' => $match->id,
            'fixture_id' => $fixture->id,
            'user_id' => $userId,
            'action' => $action,
            'description' => $this->auditDescription($action, $changes),
            'changes' => $changes,
        ]);
    }

    /**
     * @param  array<string, mixed>  $changes
     */
    private function auditDescription(string $action, array $changes): ?string
    {
        return match ($action) {
            'result_created' => 'تم تسجيل نتيجة المباراة',
            'result_updated' => 'تم تعديل نتيجة المباراة',
            'event_added' => 'تم إضافة حدث ('.$changes['type'].' - دقيقة '.$changes['minute'].')',
            'event_updated' => 'تم تعديل حدث ('.$changes['type'].' - دقيقة '.$changes['minute'].')',
            'event_player_corrected' => 'تم تصحيح اسم اللاعب في الحدث (دقيقة '.($changes['minute'] ?? '—').')',
            'event_deleted' => 'تم حذف حدث',
            default => null,
        };
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function assertEventPayload(Fixture $fixture, array $data, ?int $ignoredEventId = null): void
    {
        $type = isset($data['type']) ? MatchEventType::tryFrom((string) $data['type']) : null;

        if (! $type) {
            throw new DomainException('نوع الحدث غير صالح');
        }

        $teamId = isset($data['team_id']) ? (int) $data['team_id'] : null;
        $playerId = isset($data['player_id']) ? (int) $data['player_id'] : null;
        $assistPlayerId = isset($data['assist_player_id']) ? (int) $data['assist_player_id'] : null;

        if ($teamId !== null
            && ! in_array($teamId, [(int) $fixture->home_team_id, (int) $fixture->away_team_id], true)) {
            throw new DomainException('الفريق المحدد لا يشارك في هذه المباراة');
        }

        $this->assertEventMinuteWithinLimits($fixture, $data);
        $this->assertEventChronology($fixture, $data, $ignoredEventId);

        if ($playerId !== null) {
            if ($teamId === null) {
                throw new DomainException('يجب تحديد الفريق الذي يلعب فيه اللاعب');
            }

            if (! Player::query()->whereKey($playerId)->where('team_id', $teamId)->exists()) {
                throw new DomainException('اللاعب المحدد لا ينتمي إلى الفريق المختار');
            }

            $minute = (int) ($data['minute'] ?? 0);

            if ($this->playerRedCarded($fixture, $playerId, $minute, $ignoredEventId)) {
                throw new DomainException('لا يمكن إضافة أحداث للاعب المطرود في هذه المباراة');
            }

            $allowForce = (bool) ($data['force'] ?? $data['force_disciplinary'] ?? false);

            if (! $allowForce && $this->suspensions->playerIsSuspended($fixture, $playerId)) {
                throw new DomainException('لا يمكن تسجيل أحداث للاعب الموقوف في هذه المباراة');
            }
        }

        if ($assistPlayerId !== null) {
            if ($teamId === null) {
                throw new DomainException('يجب تحديد الفريق الذي يلعب فيه اللاعب');
            }

            if (! Player::query()->whereKey($assistPlayerId)->where('team_id', $teamId)->exists()) {
                throw new DomainException('اللاعب المساعد لا ينتمي إلى الفريق المختار');
            }

            $allowForce = (bool) ($data['force'] ?? $data['force_disciplinary'] ?? false);

            if (! $allowForce && $this->suspensions->playerIsSuspended($fixture, $assistPlayerId)) {
                throw new DomainException('لا يمكن تسجيل أحداث للاعب الموقوف في هذه المباراة');
            }

            if ($playerId !== null && $assistPlayerId === $playerId) {
                throw new DomainException('لا يمكن أن يكون نفس اللاعب صانعاً ومسجلاً للهدف');
            }
        }

        if ($type === MatchEventType::Substitution && ($playerId === null || $assistPlayerId === null)) {
            throw new DomainException('التبديل يتطلب لاعباً خارجاً وآخر داخلاً');
        }
    }

    private function assertEventBelongsToMatch(Fixture $fixture, MatchEvent $event): void
    {
        if ((int) $event->match_id !== (int) $fixture->match_id) {
            throw new DomainException('الحدث لا ينتمي إلى هذه المباراة', 404);
        }
    }

    private function assertMatchEditable(FootballMatch $match): void
    {
        if (! $match->status->isEditable()) {
            throw new DomainException('لا يمكن تعديل مباراة منتهية أو ملغاة');
        }
    }

    private function assertEventChronology(Fixture $fixture, array $data, ?int $ignoredEventId = null): void
    {
        $minute = (int) ($data['minute'] ?? 0);

        if (! $fixture->match_id) {
            return;
        }

        $half = $this->resolveEventHalf($fixture, $data);

        $lastEvent = MatchEvent::query()
            ->where('match_id', $fixture->match_id)
            ->where('half', $half)
            ->when($ignoredEventId, fn ($query) => $query->where('id', '!=', $ignoredEventId))
            ->orderByDesc('minute')
            ->orderByDesc('id')
            ->first();

        if ($lastEvent && $minute < (int) $lastEvent->minute) {
            throw new DomainException("الدقيقة {$minute} أقل من ترتيب الأحداث الحالي في الشوط ({$lastEvent->minute})");
        }
    }

    private function assertEventMinuteWithinLimits(Fixture $fixture, array $data): void
    {
        $minute = (int) ($data['minute'] ?? 0);
        $addedTime = (int) ($data['added_time'] ?? 0);

        if ($minute < 1) {
            throw new DomainException('الدقيقة يجب أن تكون أكبر من صفر');
        }

        if ($addedTime > 30) {
            throw new DomainException('الوقت بدل الضائع لا يمكن أن يتجاوز 30 دقيقة');
        }

        $tournament = $this->tournamentFor($fixture);

        $half = $this->normalizeHalf($data['half'] ?? null);
        $isLive = $fixture->match?->status instanceof MatchStatus && $fixture->match->status->isLive();

        if ($half !== null || $isLive) {
            // Per-half scale: minutes are relative to the recorded half, each
            // half running 1..(half duration + that half's extra time).
            $resolvedHalf = $half ?? $fixture->match->currentHalf() ?? 'first';
            $maxMinute = $tournament->halfDurationMinutes() + $tournament->extraMinutesForHalf($resolvedHalf);

            if ($minute > $maxMinute) {
                throw new DomainException("الدقيقة {$minute} تتجاوز الحد الأقصى للشوط ({$maxMinute} دقيقة)");
            }

            return;
        }

        // Legacy whole-match scale for directly-entered final results that do
        // not carry a per-half marker.
        $maxMinute = ($tournament->match_duration_minutes ?: 90) + 30;

        if ($minute > $maxMinute) {
            throw new DomainException("الدقيقة {$minute} تتجاوز الحد الأقصى للمباراة ({$maxMinute} دقيقة)");
        }
    }

    /**
     * Resolve the `half` for an event payload. Falls back to the match's
     * current live phase so a live event during the second half is recorded
     * against that half even when the client omits the field.
     */
    private function resolveEventHalf(Fixture $fixture, array $data): string
    {
        $half = $this->normalizeHalf($data['half'] ?? null);

        if ($half) {
            return $half;
        }

        $current = $fixture->match?->currentHalf() ?? 'first';

        return $current ?? 'first';
    }

    private function normalizeHalf(mixed $half): ?string
    {
        $value = is_string($half) ? strtolower(trim($half)) : null;

        return in_array($value, ['first', 'second'], true) ? $value : null;
    }

    private function playerRedCarded(Fixture $fixture, int $playerId, int $minute, ?int $ignoredEventId): bool
    {
        if (! $fixture->match_id) {
            return false;
        }

        return MatchEvent::query()
            ->where('match_id', $fixture->match_id)
            ->where('player_id', $playerId)
            ->where('minute', '<=', $minute)
            ->where(function ($query) {
                $query->whereIn('type', [MatchEventType::RedCard->value, MatchEventType::SecondYellow->value])
                    ->orWhere(function ($q) {
                        $q->where('type', MatchEventType::Foul->value)
                            ->whereIn('punishment', [
                                MatchPunishment::Red->value,
                                MatchPunishment::SecondYellow->value,
                            ]);
                    });
            })
            ->when($ignoredEventId, fn ($query) => $query->where('id', '!=', $ignoredEventId))
            ->exists();
    }
}
