<?php

namespace App\Domains\Tournament\Services;

use App\Domains\Competition\Enums\FixtureStatus;
use App\Domains\Competition\Enums\RoundStage;
use App\Domains\Competition\Models\Fixture;
use App\Domains\Competition\Models\Group;
use App\Domains\Competition\Models\Round;
use App\Domains\Competition\Models\Season;
use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use App\Domains\Tournament\Services\TournamentFixtureService;
use Illuminate\Support\Facades\DB;

class TournamentBracketService
{
    public function __construct(
        private readonly TournamentSetupService $setup,
        private readonly TournamentStandingsService $standings,
    ) {}

    /**
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function generateBracket(Tournament $tournament, ?string $mode = null): array
    {
        return DB::transaction(function () use ($tournament, $mode) {
            $this->setup->buildStructure($tournament);

            $season = $tournament->season ?: Season::find($tournament->season_id);

            $six = $this->isSixTeamBracket($tournament);
            $planMode = ($tournament->plan ?? [])['knockout']['mode'] ?? null;
            $effectiveMode = $mode ?? $planMode ?? ($six ? 'byes' : null);

            $this->setup->ensureKnockoutRounds($tournament, $season, $effectiveMode);

            $rounds = Round::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->where('stage', '!=', RoundStage::Group)
                ->orderBy('order_index')
                ->get();

            if ($rounds->isEmpty()) {
                throw new DomainException(
                    in_array($tournament->tournament_format, ['groups_knockout', 'groups_double_round_robin_knockout'], true)
                        ? 'أكمل جميع مباريات دور المجموعات لإنشاء الأدوار الإقصائية'
                        : 'صيغة البطولة لا تتضمن أدواراً إقصائية'
                );
            }

            $knockoutTeams = $this->effectiveKnockoutCount($tournament);
            $playInTarget = $this->setup->playInSizes($knockoutTeams)['target'];

            $expectedCounts = match ($effectiveMode) {
                'bye_final' => $this->setup->ceilHalvingWidths($knockoutTeams),
                default => array_map(function (Round $round) use ($knockoutTeams) {
                    return match ($round->stage) {
                        RoundStage::RoundOf16 => 8,
                        RoundStage::Quarterfinal => 4,
                        RoundStage::Semifinal => 2,
                        RoundStage::ThirdPlace => 1,
                        RoundStage::Final => 1,
                        RoundStage::PlayIn => $this->setup->playInSizes($knockoutTeams)['matches'],
                        default => 1,
                    };
                }, $rounds->all()),
            };

            $fixturesByRound = [];

            foreach ($rounds as $index => $round) {
                $expected = $expectedCounts[$index] ?? 0;
                $existingCount = Fixture::query()->where('round_id', $round->id)->count();

                for ($i = $existingCount; $i < $expected; $i++) {
                    Fixture::create([
                        'competition_id' => $tournament->competition_id,
                        'season_id' => $tournament->season_id,
                        'round_id' => $round->id,
                        'group_id' => null,
                        'home_team_id' => null,
                        'away_team_id' => null,
                        'status' => FixtureStatus::Scheduled,
                    ]);
                }

                $fixturesByRound[$round->id] = Fixture::query()
                    ->where('round_id', $round->id)
                    ->orderBy('id')
                    ->pluck('id')
                    ->values()
                    ->all();
            }

            $this->wireBracketSources($rounds, $fixturesByRound);

            if ($effectiveMode === 'byes') {
                $this->wireSixByesSources($fixturesByRound);
            }

            if ($effectiveMode === 'bye_final') {
                $this->wireOddByeFoldSources($rounds, $fixturesByRound);
            }

            $plan = $tournament->plan ?? [];
            $plan['bracket'] = [
                'rounds' => $rounds->map(fn (Round $round) => [
                    'round_id' => $round->id,
                    'stage' => $round->stage->value,
                    'name' => $round->name,
                    'order_index' => $round->order_index,
                ])->all(),
            ];

            if ($effectiveMode !== null) {
                $plan['knockout'] = array_merge($plan['knockout'] ?? [], ['mode' => $effectiveMode]);
            }

            $tournament->forceFill(['plan' => $plan])->save();

            return $this->bracket($tournament);
        });
    }

    /**
     * Build the Option B structure: seed the six registered teams into two
     * mini-groups (A/B) so the committee generates round-robin fixtures for each
     * and then populates the semis from the mini-group standings.
     *
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function generateGroups6(Tournament $tournament): array
    {
        return DB::transaction(function () use ($tournament) {
            if (! $this->isSixTeamBracket($tournament)) {
                throw new DomainException('صيغة توليد الأدوار من مجموعات مصغرة غير متاحة لهذه البطولة');
            }

            $seeds = array_slice($this->qualifiedTeamIds($tournament), 0, 6);

            $this->generateBracket($tournament, 'groups6');
            $this->seedGroups6($tournament, $seeds);

            return $this->bracket($tournament);
        });
    }

    /**
     * Populate the Option B semis from the mini-group standings: A1 vs B2 and
     * B1 vs A2. Guarded so it only runs once the whole mini-group round-robin is
     * finished.
     *
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function populateGroups6(Tournament $tournament): array
    {
        return DB::transaction(function () use ($tournament) {
            $plan = $tournament->plan ?? [];
            $groups6 = $plan['knockout']['groups'] ?? null;

            if (! $groups6 || count($groups6) !== 2) {
                throw new DomainException('لم تُنشأ المجموعات المصغرة بعد — أنشئ السلم أولاً من صفحة السلم');
            }

            if (! $this->setup->groupStageComplete($tournament)) {
                throw new DomainException('أكمل جميع مباريات أدوار المجموعات المصغرة قبل تعبئة المتأهلين');
            }

            $standings = $this->standings->standingsInGroups($tournament, array_column($groups6, 'id'));
            $byGroup = [];

            foreach ($standings['groups'] as $group) {
                $byGroup[$group['group_id']] = $group['rows'];
            }

            $a = $byGroup[(int) $groups6[0]['id']] ?? [];
            $b = $byGroup[(int) $groups6[1]['id']] ?? [];

            if (count($a) < 2 || count($b) < 2) {
                throw new DomainException('لا تكفي الفرق المصنفة في المجموعات المصغرة للتأهل إلى الأدوار الإقصائية');
            }

            $pairs = [
                ['home' => (int) $a[0]['team_id'], 'away' => (int) $b[1]['team_id']],
                ['home' => (int) $b[0]['team_id'], 'away' => (int) $a[1]['team_id']],
            ];

            $firstRound = Round::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->where('stage', '!=', RoundStage::Group)
                ->orderBy('order_index')
                ->first();

            if (! $firstRound) {
                throw new DomainException('لا توجد أدوار إقصائية في هذه البطولة');
            }

            $fixtures = Fixture::query()
                ->where('round_id', $firstRound->id)
                ->orderBy('id')
                ->get();

            foreach ($fixtures as $index => $fixture) {
                $pair = $pairs[$index] ?? null;

                if (! $pair) {
                    break;
                }

                $fixture->forceFill([
                    'home_team_id' => $pair['home'],
                    'away_team_id' => $pair['away'],
                    'bye_team_id' => null,
                    'status' => FixtureStatus::Scheduled,
                ])->save();

                $this->ensureMatch($tournament, $fixture);
            }

            $this->rebuildBracket($tournament);

            return $this->bracket($tournament);
        });
    }

    /**
     * Proposes an automatic group-based knockout draw pairing.
     * Pairs group winners with runners-up from adjacent active groups
     * following configured group order (e.g. A1 vs B2, B1 vs A2, G1 vs I2, I1 vs G2).
     *
     * @return array{
     *   assignments: array<int, array{fixture_id: int|null, home_team_id: int, away_team_id: int, home_team: mixed, away_team: mixed, match_label: string}>,
     *   method: string,
     *   groups_order: array<int, string>,
     *   rules_respected: bool
     * }
     */
    public function proposeAutomaticDraw(Tournament $tournament): array
    {
        $this->setup->cleanupEmptyGroups($tournament);

        $fixturesService = app(TournamentFixtureService::class);
        $qualifiedInfo = $fixturesService->qualifiedTeamsDetailed($tournament);
        $qualifiedTeams = $qualifiedInfo['teams'] ?? [];

        if (empty($qualifiedTeams)) {
            throw new DomainException('لا توجد فرق متأهلة لحساب القرعة التلقائية');
        }

        // Active participating groups in official order
        $participatingGroupIds = $this->setup->participatingGroupIds($tournament);
        $groups = Group::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->whereIn('id', $participatingGroupIds)
            ->orderBy('id')
            ->get();

        $planGroupNames = ($tournament->plan ?? [])['group_names'] ?? [];

        // Map group_id to { id, name, rank1: Team, rank2: Team }
        $groupMap = [];
        foreach ($groups as $group) {
            $gId = (int) $group->id;
            $gName = $planGroupNames[$gId] ?? $group->name;
            $teamsInG = array_values(array_filter($qualifiedTeams, fn ($t) => (int) ($t['group_id'] ?? 0) === $gId));

            $rank1 = collect($teamsInG)->firstWhere('rank', 1);
            $rank2 = collect($teamsInG)->firstWhere('rank', 2);

            if ($rank1 && $rank2) {
                $groupMap[] = [
                    'group_id' => $gId,
                    'group_name' => $gName,
                    'winner' => $rank1,
                    'runner_up' => $rank2,
                ];
            }
        }

        if (empty($groupMap)) {
            throw new DomainException('لم يتم العثور على متصدرين ووصيفين مكتملين في المجموعات المشاركة');
        }

        // Ensure first knockout round fixtures exist
        $firstRoundId = $this->firstKnockoutRoundId($tournament);
        if (! $firstRoundId) {
            try {
                $this->generateBracket($tournament);
                $firstRoundId = $this->firstKnockoutRoundId($tournament);
            } catch (\Throwable $e) {
                // Keep firstRoundId null if cannot generate yet
            }
        }

        $fixtures = collect();
        if ($firstRoundId) {
            $fixtures = Fixture::query()
                ->where('round_id', $firstRoundId)
                ->orderBy('id')
                ->get();
        }

        $numGroups = count($groupMap);
        $matchups = [];

        // Pair adjacent groups: (0, 1), (2, 3), (4, 5)...
        for ($i = 0; $i < $numGroups; $i += 2) {
            if ($i + 1 < $numGroups) {
                $gA = $groupMap[$i];
                $gB = $groupMap[$i + 1];

                // Match 2k: Winner(A) vs Runner-up(B)
                $matchups[] = [
                    'home_team' => $gA['winner'],
                    'away_team' => $gB['runner_up'],
                ];

                // Match 2k+1: Winner(B) vs Runner-up(A)
                $matchups[] = [
                    'home_team' => $gB['winner'],
                    'away_team' => $gA['runner_up'],
                ];
            } else {
                // Single odd group: fallback
                $gA = $groupMap[$i];
                $matchups[] = [
                    'home_team' => $gA['winner'],
                    'away_team' => $gA['runner_up'],
                ];
            }
        }

        // Wire matchups to fixture IDs
        $assignments = [];
        foreach ($matchups as $idx => $m) {
            $fixture = $fixtures->get($idx);
            $matchLabel = match ($numGroups) {
                2 => 'نصف النهائي ' . ($idx + 1),
                default => 'ربع النهائي QF' . ($idx + 1),
            };

            $assignments[] = [
                'fixture_id' => $fixture?->id,
                'home_team_id' => $m['home_team']['team_id'],
                'away_team_id' => $m['away_team']['team_id'],
                'home_team' => $m['home_team'],
                'away_team' => $m['away_team'],
                'match_label' => $matchLabel,
            ];
        }

        return [
            'assignments' => $assignments,
            'method' => 'automatic_group_adjacent',
            'groups_order' => array_column($groupMap, 'group_name'),
            'rules_respected' => true,
        ];
    }

    /**
     * Pre-generation gate used by the committee bracket page and the fixtures
     * drawer: tells the client exactly how many teams enter the knockout and
     * whether that count is valid, needs one of the 6-team choices, opens the
     * unbalanced-knockout choice (play-in vs. balanced byes) or is simply
     * invalid for a straight bracket.
     *
     * @return array{count: int, status: string, options: array<int, string>, trail?: array<int, int>}
     */
    public function knockoutValidation(Tournament $tournament): array
    {
        if (in_array($tournament->tournament_format, ['groups_only', 'league'], true)) {
            return [
                'count' => 0,
                'status' => 'ok',
                'options' => [],
            ];
        }

        $count = $this->effectiveKnockoutCount($tournament);
        $mode = ($tournament->plan ?? [])['knockout']['mode'] ?? null;

        if (in_array($tournament->tournament_format, ['groups_knockout', 'groups_double_round_robin_knockout'], true)) {
            $details = $this->setup->groupStageDetails($tournament);
            if (! $details['complete']) {
                // Only block if there are genuinely unfinished fixtures in participating groups
                $hasRealIncomplete = collect($details['incomplete_groups'] ?? [])
                    ->contains(fn ($grp) => ($grp['remaining_matches'] ?? 0) > 0 && ($grp['total_matches'] ?? 0) > 0);

                if ($hasRealIncomplete) {
                    return [
                        'count' => $count,
                        'status' => 'incomplete_groups',
                        'options' => [],
                        'mode' => $mode,
                        'group_stage_complete' => false,
                        'explanation' => $details['explanation'],
                        'incomplete_groups' => $details['incomplete_groups'],
                    ];
                }
            }

            $gate = $this->knockoutGateFor($count, $mode);
            $gate['group_stage_complete'] = true;
            return $gate;
        }

        $registered = count($this->qualifiedTeamIds($tournament));

        if ($registered !== $count) {
            return [
                'count' => $registered,
                'status' => 'invalid',
                'options' => [],
            ];
        }

        return $this->knockoutGateFor($count, $mode);
    }

    /**
     * @return array{count: int, status: string, options: array<int, string>, trail?: array<int, int>, mode?: string|null}
     */
    private function knockoutGateFor(int $count, ?string $mode): array
    {
        if ($this->isPowerOfTwo($count)) {
            return [
                'count' => $count,
                'status' => 'ok',
                'options' => [],
                'mode' => $mode,
            ];
        }

        if ($count === 6) {
            $chosen = in_array($mode, ['byes', 'groups6'], true);

            return [
                'count' => 6,
                'status' => $chosen ? 'ok' : 'choice',
                'options' => ['standard_byes', 'groups6'],
                'mode' => $mode,
            ];
        }

        $chosen = in_array($mode, ['playin', 'bye_final'], true);

        return [
            'count' => $count,
            'status' => $chosen ? 'ok' : 'choice',
            'options' => ['playin', 'bye_final'],
            'trail' => $this->survivorTrail($count),
            'mode' => $mode,
        ];
    }

    public function isPowerOfTwo(int $n): bool
    {
        return $n >= 2 && ($n & ($n - 1)) === 0;
    }

    /**
     * The halving survivor trail up to the point the bracket goes unbalanced,
     * e.g. 12 teams -> [12, 6, 3, 1] (the orphaned round is the 3).
     *
     * @return array<int, int>
     */
    public function survivorTrail(int $count): array
    {
        $trail = [$count];

        while (end($trail) > 2) {
            $trail[] = intdiv(end($trail), 2);
        }

        return $trail;
    }

    /**
     * True when the configured knockout size is a non power-of-2 (an
     * unbalanced bracket that needs the play-in or balanced-byes generator).
     */
    public function isOddKnockout(Tournament $tournament): bool
    {
        return ! $this->isPowerOfTwo($this->setup->resolveKnockoutTeams($tournament));
    }

    /**
     * Registered teams ordered by their draw position (used as the knockout
     * seed order for formats without a group stage).
     *
     * @return array<int, int>
     */
    public function qualifiedTeamIds(Tournament $tournament): array
    {
        if (in_array($tournament->tournament_format, ['groups_knockout', 'groups_double_round_robin_knockout'], true)) {
            $detailed = app(TournamentFixtureService::class)->qualifiedTeamsDetailed($tournament);
            $teams = $detailed['teams'] ?? [];
            if (! empty($teams)) {
                return array_values(array_map(fn ($t) => (int) $t['team_id'], $teams));
            }
        }

        return $this->knockoutTeamIds($tournament);
    }

    /**
     * Size of the knockout stage as guaranteed by the tournament structure
     * (drives round layout and the fixtures-tab expected count).
     */
    public function effectiveKnockoutCount(Tournament $tournament): int
    {
        if (in_array($tournament->tournament_format, ['groups_knockout', 'groups_double_round_robin_knockout'], true)) {
            $detailed = app(TournamentFixtureService::class)->qualifiedTeamsDetailed($tournament);
            $qCount = count($detailed['teams'] ?? []);
            if ($qCount > 0) {
                return $qCount;
            }
        }

        return $this->setup->resolveKnockoutTeams($tournament);
    }

    /**
     * Sidecar metadata for the bracket page: which 6-team generator was used
     * and, for Option B, the mini-groups with their seeded teams.
     *
     * @return array{mode: string, groups: array<int, array<string, mixed>>|null}|null
     */
    public function bracketMeta(Tournament $tournament): ?array
    {
        $plan = $tournament->plan ?? [];
        $knockout = $plan['knockout'] ?? [];

        $groups = null;

        if (($knockout['mode'] ?? null) === 'groups6' && isset($knockout['groups'])) {
            $teams = [];

            foreach ($knockout['groups'] as $group) {
                $ids = $group['team_ids'] ?? [];
                $models = $ids ? Team::query()->withTrashed()->whereKey($ids)->get(['id', 'name', 'logo_path']) : collect();

                $teams[] = [
                    'id' => $group['id'],
                    'name' => $group['name'],
                    'teams' => $models->map(fn (Team $team) => [
                        'id' => $team->id,
                        'name' => $team->name,
                        'logo_url' => $team->logo_url,
                    ])->values()->all(),
                ];
            }

            $groups = $teams;
        }

        return [
            'mode' => $knockout['mode'] ?? null,
            'groups' => $groups,
            'draw_status' => $knockout['draw_status'] ?? 'pending',
            'draw_confirmed_at' => $knockout['draw_confirmed_at'] ?? null,
            'draw_confirmed_by' => $knockout['draw_confirmed_by'] ?? null,
            'rules' => $knockout['rules'] ?? [
                'prevent_same_group_r1' => true,
            ],
            'round_rules' => $knockout['round_rules'] ?? [],
        ];
    }

    /**
     * Id of the first knockout round (smallest order_index, non-group), if any.
     */
    public function firstKnockoutRoundId(Tournament $tournament): ?int
    {
        if (! $tournament->competition_id || ! $tournament->season_id) {
            return null;
        }

        $id = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', '!=', RoundStage::Group)
            ->orderBy('order_index')
            ->value('id');

        return $id !== null ? (int) $id : null;
    }

    /**
     * Map of fixture id => slot type ('pair' | 'bye') for the FIRST knockout
     * round only. Later rounds are fed automatically from winners, so they are
     * never user-editable slots. Group fixtures have no slot type.
     *
     * @return array<int, string>
     */
    public function slotTypesForRound(Tournament $tournament, int $roundId): array
    {
        if ($this->firstKnockoutRoundId($tournament) !== $roundId) {
            return [];
        }

        $ids = Fixture::query()
            ->where('round_id', $roundId)
            ->orderBy('id')
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        $mode = $this->bracketMode($tournament);
        $knockoutTeams = $this->setup->resolveKnockoutTeams($tournament);
        $count = count($ids);
        $types = [];

        foreach ($ids as $index => $id) {
            $types[$id] = match ($mode) {
                'playin' => $index < $this->setup->playInSizes($knockoutTeams)['matches'] ? 'pair' : 'bye',
                'bye_final' => ($knockoutTeams % 2 === 1) && $index === $count - 1 ? 'bye' : 'pair',
                'byes' => $index >= 2 ? 'bye' : 'pair',
                default => 'pair',
            };
        }

        return $types;
    }

    /**
     * Slot type of a single knockout fixture ('pair' | 'bye' | null when it is
     * a group fixture or a non-editable later round).
     */
    public function slotType(Tournament $tournament, Fixture $fixture): ?string
    {
        return $this->slotTypesForRound($tournament, (int) $fixture->round_id)[(int) $fixture->id] ?? null;
    }

    /**
     * Indexes (in fixture order) of the first knockout round that are real
     * pairing slots. Bye slots are structural placeholders filled with a single
     * team that advances directly.
     *
     * @return array<int, int>
     */
    public function pairIndexes(Tournament $tournament, int $fixtureCount): array
    {
        $mode = $this->bracketMode($tournament);
        $knockoutTeams = $this->setup->resolveKnockoutTeams($tournament);

        return match ($mode) {
            'playin' => range(0, max(0, $this->setup->playInSizes($knockoutTeams)['matches'] - 1)),
            'bye_final' => $knockoutTeams % 2 === 1 ? range(0, $fixtureCount - 2) : range(0, $fixtureCount - 1),
            'byes' => [0, 1],
            default => range(0, $fixtureCount - 1),
        };
    }

    /**
     * Effective bracket mode: the persisted plan choice wins, falling back to
     * the standard 6-team byes bracket for team-of-six tournaments.
     */
    private function bracketMode(Tournament $tournament): ?string
    {
        $mode = ($tournament->plan ?? [])['knockout']['mode'] ?? null;

        return $mode ?? ($this->isSixTeamBracket($tournament) ? 'byes' : null);
    }

    /**
     * @param  array<int, int>  $qualified  team ids ordered by rank (1st, 2nd, ...)
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function populateKnockout(Tournament $tournament, array $qualified, ?string $mode = null): array
    {
        return DB::transaction(function () use ($tournament, $qualified, $mode) {
            $mode = $mode ?? (($tournament->plan ?? [])['knockout']['mode'] ?? null);

            $this->generateBracket($tournament, $mode);

            $firstRound = Round::query()
                ->where('competition_id', $tournament->competition_id)
                ->where('season_id', $tournament->season_id)
                ->where('stage', '!=', RoundStage::Group)
                ->orderBy('order_index')
                ->first();

            if (! $firstRound) {
                throw new DomainException('لا توجد أدوار إقصائية في هذه البطولة');
            }

            $fixtures = Fixture::query()
                ->where('round_id', $firstRound->id)
                ->orderBy('id')
                ->get();

            if ($mode === 'playin') {
                return $this->populatePlayIn($tournament, $fixtures, array_values($qualified));
            }

            if ($mode === 'bye_final') {
                return $this->populateByeFinalFirstRound($tournament, $fixtures, array_values($qualified));
            }

            if ($this->isSixTeamBracket($tournament)) {
                return $this->populateSixByes($tournament, $fixtures, array_values($qualified));
            }

            $expectedCount = $fixtures->count() * 2;
            if (count($qualified) !== $expectedCount) {
                if (count($qualified) >= $expectedCount) {
                    $qualified = array_slice($qualified, 0, $expectedCount);
                } else {
                    throw new DomainException('عدد الفرق المتأهلة لا يطابق حجم الدور الأول ('.$expectedCount.')');
                }
            }

            $fixtureCount = $fixtures->count();

            foreach ($fixtures as $index => $fixture) {
                $fixture->forceFill([
                    'home_team_id' => $qualified[$index],
                    'away_team_id' => $qualified[$fixtureCount * 2 - 1 - $index],
                ])->save();

                $this->ensureMatch($tournament, $fixture);
            }

            return $this->bracket($tournament);
        });
    }

    /**
     * Populate the preliminary play-in round of an unbalanced knockout: the top
     * seeds take the seeded byes and the bottom seeds play the |N - target|
     * elimination matches. The winners join the byes into the balanced bracket.
     *
     * @param  \Illuminate\Support\Collection<int, Fixture>  $fixtures
     * @param  array<int, int>  $seeds
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    private function populatePlayIn(Tournament $tournament, $fixtures, array $seeds): array
    {
        $count = count($seeds);
        $sizes = $this->setup->playInSizes($count);
        [$matches, $byes, $target] = [$sizes['matches'], $sizes['byes'], $sizes['target']];

        if ($matches < 1) {
            throw new DomainException('لا حاجة لدور تمهيدي لهذا العدد من الفرق');
        }

        $order = collect($fixtures)->values();

        if ($order->count() < $target) {
            throw new DomainException('بنية الدور التمهيدي غير مكتملة — أعد إنشاء السلم');
        }

        $participants = array_slice($seeds, $byes, $matches * 2);
        $pairs = $this->pairsFromSeeds($participants);

        foreach ($order->take($matches)->values() as $index => $fixture) {
            $pair = $pairs[$index];

            $fixture->forceFill([
                'home_team_id' => $pair[0],
                'away_team_id' => $pair[1],
                'bye_team_id' => null,
                'status' => FixtureStatus::Scheduled,
            ])->save();

            $this->ensureMatch($tournament, $fixture);
        }

        for ($i = 0; $i < $byes; $i++) {
            $order[$matches + $i]->forceFill([
                'home_team_id' => null,
                'away_team_id' => null,
                'bye_team_id' => $seeds[$i],
                'status' => FixtureStatus::Bye,
            ])->save();
        }

        $this->rebuildBracket($tournament);

        return $this->bracket($tournament);
    }

    /**
     * Populate the first round of a balanced-byes bracket (`bye_final`): the
     * first round is standard pairwise seeding when the field is even; an odd
     * field gives the top-ranked qualifier a seeded bye in the last slot.
     *
     * @param  \Illuminate\Support\Collection<int, Fixture>  $fixtures
     * @param  array<int, int>  $seeds
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    private function populateByeFinalFirstRound(Tournament $tournament, $fixtures, array $seeds): array
    {
        $count = count($seeds);
        $half = intdiv($count, 2);
        $odd = $count % 2 === 1;

        $order = collect($fixtures)->values();

        if ($order->count() < $half + ($odd ? 1 : 0)) {
            throw new DomainException('بنية الأدوار الإقصائية غير مكتملة — أعد إنشاء السلم');
        }

        if ($odd) {
            $participants = array_slice($seeds, 1);

            $order[$half]->forceFill([
                'home_team_id' => null,
                'away_team_id' => null,
                'bye_team_id' => $seeds[0],
                'status' => FixtureStatus::Bye,
            ])->save();
        } else {
            $participants = $seeds;
        }

        $pairs = $this->pairsFromSeeds($participants);

        foreach ($order->take($half)->values() as $index => $fixture) {
            $pair = $pairs[$index];

            $fixture->forceFill([
                'home_team_id' => $pair[0],
                'away_team_id' => $pair[1],
                'bye_team_id' => null,
                'status' => FixtureStatus::Scheduled,
            ])->save();

            $this->ensureMatch($tournament, $fixture);
        }

        $this->rebuildBracket($tournament);

        return $this->bracket($tournament);
    }

    /**
     * Standard 6-team bracket: QF pairs top-3 vs bottom-1 (3-vs-6, 4-vs-5)
     * plus two seeded byes (1st, 2nd) that enter the semis directly.
     *
     * @param  \Illuminate\Support\Collection<int, Fixture>  $fixtures
     * @param  array<int, int>  $seeds
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    private function populateSixByes(Tournament $tournament, $fixtures, array $seeds): array
    {
        $seeds = array_slice(array_values($seeds), 0, 6);

        if (count($seeds) !== 6) {
            throw new DomainException('عدد الفرق المتأهلة لا يطابق حجم السداسي (6)');
        }

        $order = collect($fixtures)->values();

        [$qf1, $qf2, $bye1, $bye2] = [$order[0] ?? null, $order[1] ?? null, $order[2] ?? null, $order[3] ?? null];

        if (! $qf1 || ! $qf2 || ! $bye1 || ! $bye2) {
            throw new DomainException('بنية السداسي غير مكتملة — أعد إنشاء السلم');
        }

        $qf1->forceFill(['home_team_id' => $seeds[2], 'away_team_id' => $seeds[5], 'bye_team_id' => null, 'status' => FixtureStatus::Scheduled])->save();
        $qf2->forceFill(['home_team_id' => $seeds[3], 'away_team_id' => $seeds[4], 'bye_team_id' => null, 'status' => FixtureStatus::Scheduled])->save();
        $bye1->forceFill(['home_team_id' => null, 'away_team_id' => null, 'bye_team_id' => $seeds[0], 'status' => FixtureStatus::Bye])->save();
        $bye2->forceFill(['home_team_id' => null, 'away_team_id' => null, 'bye_team_id' => $seeds[1], 'status' => FixtureStatus::Bye])->save();

        $this->ensureMatch($tournament, $qf1);
        $this->ensureMatch($tournament, $qf2);

        $this->rebuildBracket($tournament);

        return $this->bracket($tournament);
    }

    /**
     * Advance the bracket after a knockout result: recompute every slot from its
     * source winners (idempotent) and refresh round states. Safe to call
     * repeatedly; never creates duplicates because each slot is derived.
     */
    public function progress(Fixture $fixture, Tournament $tournament): void
    {
        if (! $fixture->round_id
            || ! $fixture->round
            || $fixture->round->stage === RoundStage::Group) {
            return;
        }

        $this->rebuildBracket($tournament);
        $this->resolveOddFolds($tournament);
        $this->syncRoundStatuses($tournament);
    }

    /**
     * Full idempotent recovery pass: recompute every knockout slot from the
     * finished state of its sources, resolve any pending balanced-byes folds,
     * then sync round states. Used by the explicit "sync" committee action
     * (also covers refresh during progression).
     *
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function progressAll(Tournament $tournament): array
    {
        return DB::transaction(function () use ($tournament) {
            $this->rebuildBracket($tournament);
            $this->resolveOddFolds($tournament);
            $this->syncRoundStatuses($tournament);

            return $this->bracket($tournament);
        });
    }

    /**
     * Recompute every knockout fixture slot from the winner of its explicit
     * source fixtures. Idempotent by construction. Throws when a winner change
     * would corrupt a downstream match that already started or finished.
     */
    public function rebuildBracket(Tournament $tournament): void
    {
        if ($tournament->competition_id && $tournament->season_id) {
            $this->ensureThirdPlaceRound($tournament);
        }

        $rounds = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', '!=', RoundStage::Group)
            ->orderBy('order_index')
            ->get()
            ->values();

        if ($rounds->count() < 2) {
            return;
        }

        $previous = Fixture::query()
            ->with('match')
            ->where('round_id', $rounds[0]->id)
            ->orderBy('id')
            ->get()
            ->values();

        $allProcessedFixturesById = $previous->keyBy('id');

        for ($i = 1; $i < $rounds->count(); $i++) {
            $currentRound = $rounds[$i];
            $current = Fixture::query()
                ->with('match')
                ->where('round_id', $currentRound->id)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->values();

            $roundsConfig = ($tournament->plan ?? [])['knockout']['rounds'] ?? [];
            $isRoundConfirmed = ($roundsConfig[$currentRound->id]['draw_status'] ?? null) === 'confirmed';

            $foldIndex = $previous->count() % 2 === 1
                ? intdiv($previous->count(), 2)
                : null;

            $isThirdPlaceRound = $currentRound->stage === RoundStage::ThirdPlace;

            foreach ($current as $index => $fixture) {
                if ($fixture->bye_team_id || ($foldIndex !== null && $index === $foldIndex)) {
                    continue;
                }

                $homeSource = $fixture->source_home_fixture_id
                    ? ($allProcessedFixturesById[$fixture->source_home_fixture_id] ?? null)
                    : ($isRoundConfirmed ? null : ($previous[$index * 2] ?? null));
                $awaySource = $fixture->source_away_fixture_id
                    ? ($allProcessedFixturesById[$fixture->source_away_fixture_id] ?? null)
                    : ($isRoundConfirmed ? null : ($previous[$index * 2 + 1] ?? null));

                $homeCandidate = $isThirdPlaceRound
                    ? $this->fixtureLoserId($homeSource)
                    : ($homeSource?->bye_team_id ?: $homeSource?->match?->winner_team_id);

                $awayCandidate = $isThirdPlaceRound
                    ? $this->fixtureLoserId($awaySource)
                    : ($awaySource?->bye_team_id ?: $awaySource?->match?->winner_team_id);

                if (! $homeCandidate && ! $awayCandidate) {
                    continue;
                }

                $targetHome = $homeCandidate ? (int) $homeCandidate : $fixture->home_team_id;
                $targetAway = $awayCandidate ? (int) $awayCandidate : $fixture->away_team_id;

                $match = $fixture->match;
                $matchStatus = $match?->status;
                $matchStatus = $matchStatus instanceof MatchStatus ? $matchStatus->value : $matchStatus;

                if ($match
                    && in_array($matchStatus, [MatchStatus::Finished->value, ...MatchStatus::live()], true)
                    && ((int) $fixture->home_team_id !== $targetHome || (int) $fixture->away_team_id !== $targetAway)) {
                    throw new DomainException('لا يمكن تغيير نتيجة هذا الدور لأن مباراة الدور التالي بدأت أو انتهت بالفعل');
                }

                $changed = false;

                if ($homeCandidate && (int) $fixture->home_team_id !== $targetHome) {
                    $fixture->home_team_id = $targetHome;
                    $changed = true;
                }

                if ($awayCandidate && (int) $fixture->away_team_id !== $targetAway) {
                    $fixture->away_team_id = $targetAway;
                    $changed = true;
                }

                if ($changed) {
                    $fixture->save();

                    if ($match && in_array($matchStatus, [MatchStatus::Scheduled->value, MatchStatus::Postponed->value], true)) {
                        $match->forceFill([
                            'home_team_id' => $targetHome,
                            'away_team_id' => $targetAway,
                        ])->save();
                    }
                }

                if ($targetHome && $targetAway) {
                    $this->ensureMatch($tournament, $fixture);
                }
            }

            foreach ($current as $f) {
                $allProcessedFixturesById->put($f->id, $f);
            }

            if ($currentRound->stage !== RoundStage::ThirdPlace) {
                $previous = $current;
            }
        }
    }

    /**
     * Resolve every balanced-byes fold slot (`bye_final` mode). A fold is a
     * round fed by an odd number of advancers: the next round holds (w-1)/2 real
     * matches plus one seeded bye. Whenever the previous round is fully closed
     * the survivors are ranked by the tournament standings — the best qualifies
     * into the bye slot straight and the rest are paired into the real matches.
     * Stale (incomplete) folds are reset so undo stays consistent.
     */
    public function resolveOddFolds(Tournament $tournament): void
    {
        if (! $tournament->competition_id || ! $tournament->season_id) {
            return;
        }

        $rounds = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', '!=', RoundStage::Group)
            // The third-place match feeds nothing: left in, its single fixture reads as an odd round and wipes the final.
            ->where('stage', '!=', RoundStage::ThirdPlace)
            ->orderBy('order_index')
            ->get()
            ->values();

        if ($rounds->count() < 2) {
            return;
        }

        for ($i = 1; $i < $rounds->count(); $i++) {
            $previous = Fixture::query()
                ->with('match')
                ->where('round_id', $rounds[$i - 1]->id)
                ->orderBy('id')
                ->get()
                ->values();

            if ($previous->count() % 2 === 0) {
                continue;
            }

            $current = Fixture::query()
                ->where('round_id', $rounds[$i]->id)
                ->orderBy('id')
                ->get()
                ->values();

            if ($current->isEmpty()) {
                continue;
            }

            $track = $this->advancerTrack($previous);

            if (! $track) {
                $this->resetRound($rounds[$i]);
                $this->rebuildBracket($tournament);

                continue;
            }

            $fold = $current->last();

            if ((bool) $fold->bye_team_id) {
                continue;
            }

            $this->resetRound($rounds[$i]);

            $ranked = $this->rankSurvivors($tournament, $track);
            $top = array_shift($ranked);

            $current = Fixture::query()
                ->where('round_id', $rounds[$i]->id)
                ->orderBy('id')
                ->get()
                ->values();

            $fold = $current->last();

            $fold->forceFill([
                'home_team_id' => null,
                'away_team_id' => null,
                'bye_team_id' => $top,
                'status' => FixtureStatus::Bye,
            ])->save();

            $pairs = $this->pairsFromSeeds($ranked);

            foreach ($current->take(count($pairs))->values() as $index => $fixture) {
                $pair = $pairs[$index];

                $fixture->forceFill([
                    'home_team_id' => $pair[0],
                    'away_team_id' => $pair[1],
                    'bye_team_id' => null,
                    'status' => FixtureStatus::Scheduled,
                ])->save();

                $this->ensureMatch($tournament, $fixture);
            }

            $this->rebuildBracket($tournament);
        }
    }

    /**
     * Ordered list of advancers from a (fully closed) previous round: every
     * bye contributes its seeded team, every real fixture its winner. Returns
     * null while the round still has open slots.
     *
     * @param  \Illuminate\Support\Collection<int, Fixture>  $fixtures
     * @return array<int, int>|null
     */
    private function advancerTrack($fixtures): ?array
    {
        $track = [];

        foreach ($fixtures as $fixture) {
            $team = $fixture->bye_team_id ?: $fixture->match?->winner_team_id;

            if (! $team) {
                return null;
            }

            $track[] = (int) $team;
        }

        return $track;
    }

    /**
     * Rank the given survivor ids by the tournament standings (points, goal
     * difference, goals for, then id) so the best-ranked survivor earns the bye.
     *
     * @param  array<int, int>  $teamIds
     * @return array<int, int>
     */
    private function rankSurvivors(Tournament $tournament, array $teamIds): array
    {
        $byTeam = [];

        foreach ($this->standings->standings($tournament)['groups'] as $group) {
            foreach ($group['rows'] as $row) {
                $byTeam[(int) $row['team_id']] = $row;
            }
        }

        $list = array_map(
            fn (int $id) => $byTeam[$id] ?? ['team_id' => $id, 'points' => 0, 'goal_difference' => 0, 'goals_for' => 0],
            $teamIds,
        );

        usort($list, function (array $a, array $b) {
            return (int) $b['points'] <=> (int) $a['points']
                ?: (int) $b['goal_difference'] <=> (int) $a['goal_difference']
                ?: (int) $b['goals_for'] <=> (int) $a['goals_for']
                ?: (int) $a['team_id'] <=> (int) $b['team_id'];
        });

        return array_map(fn (array $row) => (int) $row['team_id'], $list);
    }

    /**
     * Blank a whole knockout round back to unseeded scheduled fixtures so a
     * fold can be re-seeded (or left empty while its source is incomplete).
     */
    private function resetRound(Round $round): void
    {
        $fixtures = Fixture::query()
            ->where('round_id', $round->id)
            ->get(['id', 'match_id']);

        $matchIds = $fixtures->pluck('match_id')->filter()->values();

        if ($matchIds->isNotEmpty()) {
            FootballMatch::whereKey($matchIds->all())->delete();
        }

        Fixture::query()
            ->where('round_id', $round->id)
            ->update([
                'home_team_id' => null,
                'away_team_id' => null,
                'bye_team_id' => null,
                'match_id' => null,
                'status' => FixtureStatus::Scheduled,
            ]);
    }

    /**
     * First-round pairings for a balanced-byes bracket: 1-vs-last, 2-vs-next,
     * etc. Odd fields skip the top-ranked qualifier (its bye is the last slot
     * of the round).
     *
     * @param  array<int, int>  $seeds
     * @return array<int, array{0: int, 1: int}>
     */
    public function firstRoundPairsForByeFinal(array $seeds): array
    {
        $seeds = array_values($seeds);

        if (count($seeds) % 2 === 1 && count($seeds) > 1) {
            $seeds = array_slice($seeds, 1);
        }

        return $this->pairsFromSeeds($seeds);
    }

    /**
     * Removes the third-place round when the admin switches the option off. Refused
     * when that round already has a scheduled or played match, so match data is kept.
     *
     * @return string|null an error message when removal is refused, otherwise null
     */
    public function removeThirdPlaceRound(Tournament $tournament): ?string
    {
        if (! $tournament->competition_id || ! $tournament->season_id) {
            return null;
        }

        $round = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', RoundStage::ThirdPlace)
            ->first();

        if (! $round) {
            return null;
        }

        $fixtures = Fixture::query()->where('round_id', $round->id)->get();

        if ($fixtures->contains(fn (Fixture $fixture) => $fixture->match_id !== null || $fixture->scheduled_at !== null)) {
            return 'لا يمكن إيقاف مباراة الترتيب لأنها مبرمجة بالفعل. احذف موعدها أولاً.';
        }

        DB::transaction(function () use ($round, $fixtures) {
            Fixture::query()->whereIn('id', $fixtures->pluck('id'))->delete();
            $round->delete();
        });

        return null;
    }

    /**
     * Ensure a Third-Place playoff round exists for knockouts with semifinal and final.
     * Auto-wires losers of Semifinal 1 and Semifinal 2 without breaking existing rounds.
     */
    public function ensureThirdPlaceRound(Tournament $tournament): ?Round
    {
        // The admin can switch the placement match off in the tournament settings.
        if (! $tournament->third_place_enabled) {
            return null;
        }

        if (! $tournament->competition_id || ! $tournament->season_id) {
            return null;
        }

        $existingRounds = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', '!=', RoundStage::Group)
            ->orderBy('order_index')
            ->get();

        $thirdPlaceRound = $existingRounds->firstWhere('stage', RoundStage::ThirdPlace);
        $semifinalRound = $existingRounds->firstWhere('stage', RoundStage::Semifinal);
        $finalRound = $existingRounds->firstWhere('stage', RoundStage::Final);

        // Third place match is only applicable when there is a semifinal and a final
        if (! $semifinalRound || ! $finalRound) {
            return $thirdPlaceRound;
        }

        $sfFixtures = Fixture::query()
            ->with(['match', 'homeTeam', 'awayTeam'])
            ->where('round_id', $semifinalRound->id)
            ->orderBy('id')
            ->get();

        // Must have at least 2 semifinal fixtures to have a 3rd place playoff
        if ($sfFixtures->count() < 2) {
            return $thirdPlaceRound;
        }

        $sf1 = $sfFixtures[0];
        $sf2 = $sfFixtures[1];
        $loser1 = $this->fixtureLoserId($sf1);
        $loser2 = $this->fixtureLoserId($sf2);

        if (! $thirdPlaceRound) {
            // Adjust order_index so third_place is between semifinal and final
            $targetOrder = $semifinalRound->order_index + 1;
            if ($finalRound->order_index <= $targetOrder) {
                $finalRound->forceFill(['order_index' => $targetOrder + 1])->save();
            }

            $thirdPlaceRound = Round::create([
                'competition_id' => $tournament->competition_id,
                'season_id' => $tournament->season_id,
                'name' => 'مباراة الترتيب (المركز الثالث والرابع)',
                'stage' => RoundStage::ThirdPlace,
                'order_index' => $targetOrder,
                'status' => $semifinalRound->status === Round::STATUS_COMPLETED ? Round::STATUS_AVAILABLE : Round::STATUS_LOCKED,
            ]);

            $fixture = Fixture::create([
                'round_id' => $thirdPlaceRound->id,
                'competition_id' => $tournament->competition_id,
                'season_id' => $tournament->season_id,
                'source_home_fixture_id' => $sf1->id,
                'source_away_fixture_id' => $sf2->id,
                'home_team_id' => $loser1,
                'away_team_id' => $loser2,
                'status' => FixtureStatus::Scheduled,
            ]);

            if ($loser1 && $loser2) {
                $this->ensureMatch($tournament, $fixture);
            }
        } else {
            // Ensure fixture exists for thirdPlaceRound
            $tpFixture = Fixture::query()
                ->where('round_id', $thirdPlaceRound->id)
                ->first();

            if (! $tpFixture) {
                $tpFixture = Fixture::create([
                    'round_id' => $thirdPlaceRound->id,
                    'competition_id' => $tournament->competition_id,
                    'season_id' => $tournament->season_id,
                    'source_home_fixture_id' => $sf1->id,
                    'source_away_fixture_id' => $sf2->id,
                    'home_team_id' => $loser1,
                    'away_team_id' => $loser2,
                    'status' => FixtureStatus::Scheduled,
                ]);
            } else {
                // If not locked/finished, update teams if losers are now determined
                $mStatus = $tpFixture->match?->status?->value ?? $tpFixture->status->value;
                if (! in_array($mStatus, [MatchStatus::Finished->value, ...MatchStatus::live()], true)) {
                    $updates = [];
                    if (! $tpFixture->source_home_fixture_id) {
                        $updates['source_home_fixture_id'] = $sf1->id;
                    }
                    if (! $tpFixture->source_away_fixture_id) {
                        $updates['source_away_fixture_id'] = $sf2->id;
                    }
                    if ($loser1 && ! $tpFixture->home_team_id) {
                        $updates['home_team_id'] = $loser1;
                    }
                    if ($loser2 && ! $tpFixture->away_team_id) {
                        $updates['away_team_id'] = $loser2;
                    }
                    if (! empty($updates)) {
                        $tpFixture->forceFill($updates)->save();
                    }
                }
            }

            if ($tpFixture && $tpFixture->home_team_id && $tpFixture->away_team_id && ! $tpFixture->match_id) {
                $this->ensureMatch($tournament, $tpFixture);
            }
        }

        return $thirdPlaceRound;
    }

    /**
     * Recompute and persist every round state: locked (previous stage not
     * complete), available (ready), in_progress (started/partially played),
     * completed (all fixtures closed).
     */
    public function syncRoundStatuses(Tournament $tournament): void
    {
        if (! $tournament->competition_id || ! $tournament->season_id) {
            return;
        }

        $this->ensureThirdPlaceRound($tournament);

        $rounds = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->orderBy('order_index')
            ->get();

        $previousComplete = true;
        $semifinalComplete = false;

        foreach ($rounds as $round) {
            if ($round->stage === RoundStage::Group) {
                $groupHasFixtures = Fixture::query()->where('round_id', $round->id)->exists();
                $complete = ! $groupHasFixtures || $this->setup->groupStageComplete($tournament);
                $status = $complete ? Round::STATUS_COMPLETED : Round::STATUS_IN_PROGRESS;
            } elseif ($round->stage === RoundStage::ThirdPlace || $round->stage === RoundStage::Final) {
                // Both ThirdPlace and Final depend on Semifinal completing, NOT on each other!
                $status = $semifinalComplete ? $this->roundStatus($round) : Round::STATUS_LOCKED;
            } else {
                $status = $previousComplete ? $this->roundStatus($round) : Round::STATUS_LOCKED;
            }

            if ($round->status !== $status) {
                $round->forceFill(['status' => $status])->save();
            }

            if ($round->stage === RoundStage::Semifinal) {
                $semifinalComplete = ($status === Round::STATUS_COMPLETED);
            }

            $previousComplete = $status === Round::STATUS_COMPLETED;
        }
    }

    /**
     * @return array<int, array{round_id: int, name: string, stage: string, status: string, fixtures: array<int, array<string, mixed>>}>
     */
    public function bracket(Tournament $tournament): array
    {
        if ($tournament->competition_id && $tournament->season_id) {
            $this->syncRoundStatuses($tournament);
        }

        $rounds = Round::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->where('stage', '!=', RoundStage::Group)
            ->orderBy('order_index')
            ->get();

        $firstTypes = [];
        $firstRoundId = $this->firstKnockoutRoundId($tournament);

        if ($firstRoundId !== null) {
            $firstTypes = $this->slotTypesForRound($tournament, $firstRoundId);
        }

        return $rounds->map(function (Round $round) use ($firstTypes) {
            $fixtures = Fixture::query()
                ->with([
                    'homeTeam' => fn ($query) => $query->withTrashed(),
                    'awayTeam' => fn ($query) => $query->withTrashed(),
                    'byeTeam' => fn ($query) => $query->withTrashed(),
                    'match',
                ])
                ->where('round_id', $round->id)
                ->orderBy('id')
                ->get();

            return [
                'round_id' => $round->id,
                'name' => $round->name,
                'stage' => $round->stage->value,
                'status' => $round->status,
                'order_index' => $round->order_index,
                'fixtures' => $fixtures->map(fn (Fixture $fixture) => [
                    'id' => $fixture->id,
                    'match_id' => $fixture->match_id,
                    'slot_type' => $firstTypes[$fixture->id] ?? null,
                    'home_team_id' => $fixture->home_team_id,
                    'away_team_id' => $fixture->away_team_id,
                    'bye_team_id' => $fixture->bye_team_id,
                    'source_home_fixture_id' => $fixture->source_home_fixture_id,
                    'source_away_fixture_id' => $fixture->source_away_fixture_id,
                    'home_team' => $fixture->homeTeam ? ['id' => $fixture->homeTeam->id, 'name' => $fixture->homeTeam->name, 'logo_url' => $fixture->homeTeam->logo_url] : null,
                    'away_team' => $fixture->awayTeam ? ['id' => $fixture->awayTeam->id, 'name' => $fixture->awayTeam->name, 'logo_url' => $fixture->awayTeam->logo_url] : null,
                    'bye_team' => $fixture->byeTeam ? ['id' => $fixture->byeTeam->id, 'name' => $fixture->byeTeam->name, 'logo_url' => $fixture->byeTeam->logo_url] : null,
                    'home_score' => $fixture->match?->home_score,
                    'away_score' => $fixture->match?->away_score,
                    'winner_team_id' => $fixture->match?->winner_team_id,
                    'status' => $fixture->match?->status?->value ?? $fixture->status->value,
                    'scheduled_at' => $fixture->scheduled_at?->toIso8601String(),
                ])->all(),
            ];
        })->all();
    }

    public function ensureMatch(Tournament $tournament, Fixture $fixture): ?FootballMatch
    {
        if ($fixture->match_id) {
            return $fixture->match;
        }

        if (! $fixture->home_team_id || ! $fixture->away_team_id) {
            return null;
        }

        $match = FootballMatch::create([
            'competition_id' => $tournament->competition_id,
            'season_id' => $tournament->season_id,
            'round_id' => $fixture->round_id,
            'group_id' => $fixture->group_id,
            'home_team_id' => $fixture->home_team_id,
            'away_team_id' => $fixture->away_team_id,
            'stadium_id' => $fixture->stadium_id,
            'status' => MatchStatus::Scheduled,
            'current_period' => 'upcoming',
            'created_by' => $tournament->organizer_id,
        ]);

        $fixture->forceFill(['match_id' => $match->id])->save();

        return $match;
    }

    public function knockoutTeamIds(Tournament $tournament): array
    {
        return TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where('status', TournamentTeam::STATUS_REGISTERED)
            ->orderBy('group_id')
            ->orderBy('group_position')
            ->pluck('team_id')
            ->all();
    }

    public function resolvedKnockoutTeams(Tournament $tournament): int
    {
        return $this->setup->resolveKnockoutTeams($tournament);
    }

    /**
     * True when a non-group format is configured and registered for exactly 6
     * teams — the only situation the 6-team generators (byes / mini-groups)
     * target. group_knockout keeps its legacy halving behaviour.
     */
    public function isSixTeamBracket(Tournament $tournament): bool
    {
        if (in_array($tournament->tournament_format, ['groups_knockout', 'groups_only', 'league', 'groups_double_round_robin_knockout'], true)) {
            return false;
        }

        return $this->setup->resolveKnockoutTeams($tournament) === 6
            && count($this->knockoutTeamIds($tournament)) === 6;
    }

    /**
     * @return array<int, int>
     */
    private function halvingCounts(int $teamCount): array
    {
        $counts = [];

        while ($teamCount > 1) {
            $counts[] = intdiv($teamCount, 2);
            $teamCount = intdiv($teamCount, 2);
        }

        return $counts;
    }

    /**
     * First-round pairings in ranking order: 1-vs-last, 2-vs-next, ...
     *
     * @param  array<int, int>  $seeds
     * @return array<int, array{0: int, 1: int}>
     */
    private function pairsFromSeeds(array $seeds): array
    {
        $seeds = array_values($seeds);
        $count = count($seeds);
        $pairs = [];

        for ($i = 0; $i < $count / 2; $i++) {
            $pairs[] = [$seeds[$i], $seeds[$count - 1 - $i]];
        }

        return $pairs;
    }

    /**
     * Override the standard halving wiring for the 6-team byes bracket: the two
     * seeded byes (QF slots 3 & 4) become home feeds of the semis, and the two
     * quarter-final winners (QF slots 1 & 2) become away feeds.
     *
     * @param  array<int, array<int, int>>  $fixturesByRound
     */
    private function wireSixByesSources(array $fixturesByRound): void
    {
        $ids = array_values($fixturesByRound);

        if (count($ids) < 2) {
            return;
        }

        [$qf, $sf] = [$ids[0], $ids[1]];

        if (count($qf) < 4 || count($sf) < 2) {
            return;
        }

        Fixture::query()->whereKey($sf[0])->update([
            'source_home_fixture_id' => $qf[2],
            'source_away_fixture_id' => $qf[0],
        ]);

        Fixture::query()->whereKey($sf[1])->update([
            'source_home_fixture_id' => $qf[3],
            'source_away_fixture_id' => $qf[1],
        ]);
    }

    /**
     * Balanced-byes wiring fix: when a round holds an odd number of fixtures the
     * next round's last slot is a seeded bye fed by standings (not by the naive
     * prev[2j]/prev[2j+1] pairing), so its explicit sources are detached.
     *
     * @param  \Illuminate\Support\Collection<int, Round>  $rounds
     * @param  array<int, array<int, int>>  $fixturesByRound
     */
    private function wireOddByeFoldSources($rounds, array $fixturesByRound): void
    {
        $roundIds = $rounds->pluck('id')->values()->all();

        for ($i = 1; $i < count($roundIds); $i++) {
            $previous = $fixturesByRound[$roundIds[$i - 1]] ?? [];
            $current = $fixturesByRound[$roundIds[$i]] ?? [];

            if (count($previous) % 2 === 0 || $current === []) {
                continue;
            }

            $foldId = (int) end($current);

            Fixture::query()->whereKey($foldId)->update([
                'source_home_fixture_id' => null,
                'source_away_fixture_id' => null,
            ]);
        }
    }

    /**
     * Materialize the two Option B mini-groups and assign the six seeds.
     *
     * @param  array<int, int>  $seeds
     */
    private function seedGroups6(Tournament $tournament, array $seeds): void
    {
        $season = $tournament->season ?: Season::find($tournament->season_id);
        $groupRound = $this->setup->ensureGroupRound($tournament, $season);

        $names = ['A', 'B'];
        $groups = [];

        foreach ($names as $name) {
            $group = Group::query()->firstOrCreate(
                [
                    'competition_id' => $tournament->competition_id,
                    'season_id' => $tournament->season_id,
                    'round_id' => $groupRound->id,
                    'name' => $name,
                ],
                [
                    'competition_id' => $tournament->competition_id,
                    'season_id' => $tournament->season_id,
                    'round_id' => $groupRound->id,
                    'name' => $name,
                ]
            );

            $groups[] = $group;
        }

        foreach (array_slice(array_values($seeds), 0, 6) as $index => $teamId) {
            $groupIndex = $index < 3 ? 0 : 1;
            $position = ($index % 3) + 1;

            TournamentTeam::query()
                ->where('tournament_id', $tournament->id)
                ->where('team_id', $teamId)
                ->where('status', TournamentTeam::STATUS_REGISTERED)
                ->update([
                    'group_id' => $groups[$groupIndex]->id,
                    'group_position' => $position,
                ]);
        }

        $plan = $tournament->plan ?? [];
        $plan['knockout']['groups'] = [
            ['id' => $groups[0]->id, 'name' => 'A', 'team_ids' => array_slice($seeds, 0, 3)],
            ['id' => $groups[1]->id, 'name' => 'B', 'team_ids' => array_slice($seeds, 3, 3)],
        ];
        $tournament->forceFill(['plan' => $plan])->save();
    }

    private function roundStatus(Round $round): string
    {
        $fixtures = Fixture::query()
            ->where('round_id', $round->id)
            ->get(['id', 'status', 'match_id', 'bye_team_id']);

        if ($fixtures->isEmpty()) {
            return Round::STATUS_AVAILABLE;
        }

        $matchIds = $fixtures->pluck('match_id')->filter()->values();
        $matchStatuses = $matchIds->isNotEmpty()
            ? FootballMatch::query()->whereKey($matchIds->all())->pluck('status', 'id')
            : collect();

        $allFinished = true;
        $anyStarted = false;
        $anyFinished = false;

        foreach ($fixtures as $fixture) {
            if ($fixture->bye_team_id) {
                continue;
            }

            if (in_array($fixture->status?->value, [FixtureStatus::Cancelled->value, FixtureStatus::Postponed->value], true)) {
                continue;
            }

            $status = $matchStatuses->get($fixture->match_id);
            $status = $status instanceof MatchStatus ? $status->value : $status;

            if (in_array($status, [MatchStatus::Finished->value, MatchStatus::Cancelled->value, MatchStatus::Postponed->value], true)) {
                $anyFinished = true;

                continue;
            }

            if (in_array($status, MatchStatus::live(), true)) {
                $anyStarted = true;
                $allFinished = false;

                continue;
            }

            $allFinished = false;
        }

        if ($allFinished) {
            return Round::STATUS_COMPLETED;
        }

        if ($anyStarted || $anyFinished) {
            return Round::STATUS_IN_PROGRESS;
        }

        return Round::STATUS_AVAILABLE;
    }

    /**
     * Wire the explicit source relationships of every knockout fixture.
     * Fixture j of round r+1 feeds from fixtures 2j (home) and 2j+1 (away) of
     * round r — the standard halving bracket.
     *
     * In tournaments with a third-place ranking match, both the Final and the
     * 3rd-Place match feed from the two Semi-Final fixtures.
     *
     * @param  \Illuminate\Support\Collection<int, Round>  $rounds
     * @param  array<int, array<int, int>>  $fixturesByRound
     */
    private function wireBracketSources($rounds, array $fixturesByRound): void
    {
        $roundList = $rounds->values();
        $semifinalRound = $roundList->firstWhere('stage', RoundStage::Semifinal);
        $semifinalFixtures = $semifinalRound ? ($fixturesByRound[$semifinalRound->id] ?? []) : [];

        for ($i = 1; $i < $roundList->count(); $i++) {
            $currentRound = $roundList[$i];
            $current = $fixturesByRound[$currentRound->id] ?? [];

            if ($currentRound->stage === RoundStage::ThirdPlace || $currentRound->stage === RoundStage::Final) {
                if (count($semifinalFixtures) >= 2 && count($current) >= 1) {
                    Fixture::query()->whereKey($current[0])->update([
                        'source_home_fixture_id' => $semifinalFixtures[0],
                        'source_away_fixture_id' => $semifinalFixtures[1],
                    ]);
                }
                continue;
            }

            $previousRound = $roundList[$i - 1];
            $previous = $fixturesByRound[$previousRound->id] ?? [];

            foreach ($current as $index => $fixtureId) {
                Fixture::query()->whereKey($fixtureId)->update([
                    'source_home_fixture_id' => $previous[$index * 2] ?? null,
                    'source_away_fixture_id' => $previous[$index * 2 + 1] ?? null,
                ]);
            }
        }
    }

    private function fixtureLoserId(?Fixture $fixture): ?int
    {
        if (! $fixture || ! $fixture->match) {
            return null;
        }

        $winnerId = (int) $fixture->match->winner_team_id;
        if (! $winnerId) {
            return null;
        }

        $homeId = (int) $fixture->home_team_id;
        $awayId = (int) $fixture->away_team_id;

        if ($winnerId === $homeId) {
            return $awayId ?: null;
        }

        if ($winnerId === $awayId) {
            return $homeId ?: null;
        }

        return null;
    }
}
