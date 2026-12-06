<?php

namespace App\Http\Controllers\Public;

use App\Domains\Competition\Models\Fixture;
use App\Domains\Match\Enums\MatchStatus;
use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\MatchEvent;
use App\Domains\Match\Models\PenaltyAward;
use App\Domains\Match\Models\PlayerPenalty;
use App\Domains\Match\Resources\EventResource;
use App\Domains\Shared\Base\Controller;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentGalleryImage;
use App\Domains\Tournament\Models\TournamentNews;
use App\Domains\Tournament\Resources\TournamentDetailResource;
use App\Domains\Tournament\Resources\TournamentFixtureResource;
use App\Domains\Tournament\Resources\TournamentLiveFixtureResource;
use App\Domains\Tournament\Resources\TournamentGalleryImageResource;
use App\Domains\Tournament\Resources\TournamentNewsResource;
use App\Domains\Tournament\Resources\TournamentPartnerResource;
use App\Domains\Tournament\Resources\TournamentResource;
use App\Domains\Tournament\Resources\TournamentSponsorResource;
use App\Domains\Tournament\Resources\TournamentTeamResource;
use App\Domains\Tournament\Services\TournamentBracketService;
use App\Domains\Tournament\Services\TournamentDrawService;
use App\Domains\Tournament\Services\TournamentStandingsService;
use App\Domains\Tournament\Services\TournamentStatisticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class PublicTournamentController extends Controller
{
    public function __construct(
        private readonly TournamentDrawService $draw,
        private readonly TournamentStandingsService $standings,
        private readonly TournamentBracketService $bracket,
        private readonly TournamentStatisticsService $statistics,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Tournament::query()
            ->with(['organizer', 'stadium'])
            ->visible();

        if ($request->filled('city_id')) {
            $city = \App\Domains\Shared\Models\City::query()->find((int) $request->query('city_id'));
            if ($city) {
                $query->where(function ($q) use ($city) {
                    $q->whereHas('stadium', fn ($s) => $s->where('city_id', $city->id))
                        ->orWhere('location', 'like', '%'.$city->name_ar.'%')
                        ->orWhere('location', 'like', '%'.$city->name.'%');
                });
            }
        }

        if ($request->filled('status')) {
            $status = $request->query('status');
            if ($status === Tournament::STATUS_OPEN_FOR_REGISTRATION) {
                $query->where('status', Tournament::STATUS_OPEN_FOR_REGISTRATION)
                    ->where(function ($q) {
                        $q->whereNull('registration_end_at')
                            ->orWhere('registration_end_at', '>=', now());
                    });
            } else {
                $query->where('status', $status);
            }
        } else {
            $query->whereIn('status', [
                Tournament::STATUS_OPEN_FOR_REGISTRATION,
                Tournament::STATUS_REGISTRATION_CLOSED,
                Tournament::STATUS_IN_PROGRESS,
                Tournament::STATUS_COMPLETED,
            ]);
        }

        if ($request->filled('tournament_format')) {
            $query->where('tournament_format', $request->query('tournament_format'));
        }

        $query->latest();

        $perPage = min(max((int) $request->query('per_page', 20), 1), 50);
        $tournaments = $query->paginate($perPage);

        return response()->json([
            'data' => TournamentResource::collection($tournaments),
            'meta' => [
                'current_page' => $tournaments->currentPage(),
                'per_page' => $tournaments->perPage(),
                'total' => $tournaments->total(),
                'last_page' => $tournaments->lastPage(),
            ],
        ]);
    }

    public function show(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        $tournament->load(['organizer', 'stadium.images'])->loadCount('tournamentTeams');

        return response()->json(['data' => new TournamentDetailResource($tournament)]);
    }

    public function recordView(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        try {
            if (! Schema::hasColumn('tournaments', 'views_count')) {
                Artisan::call('migrate', ['--force' => true]);
            }
        } catch (\Throwable $e) {
            Log::warning('Auto-migration check in recordView failed: ' . $e->getMessage());
        }

        $ip = (string) ($request->ip() ?? '');
        $ua = (string) ($request->userAgent() ?? '');
        $hash = sha1($ip . '|' . $ua);
        $cacheKey = "tour_view:{$tournament->id}:{$hash}";

        // 30-second deduplication: prevents rapid render/click spam while allowing genuine visits/reloads to count
        $isNewVisit = Cache::add($cacheKey, 1, now()->addSeconds(30));
        if ($isNewVisit) {
            try {
                Tournament::query()->whereKey($tournament->id)->increment('views_count');
                $tournament->refresh();
            } catch (\Throwable $e) {
                Log::warning('Increment views_count failed: ' . $e->getMessage());
            }
        }

        return response()->json([
            'views_count' => (int) ($tournament->views_count ?? 0),
            'recorded' => (bool) $isNewVisit,
        ]);
    }

    public function fixtures(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $fixtures = Fixture::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->with(['round', 'group', 'homeTeam', 'awayTeam', 'stadium', 'match'])
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();

        return TournamentFixtureResource::collection($fixtures);
    }

    public function live(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $fixtures = Fixture::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->whereHas('match', fn ($q) => $q->whereIn('status', MatchStatus::live()))
            ->with([
                'round', 'group', 'homeTeam', 'awayTeam', 'stadium',
                'match.events' => fn ($q) => $q->orderByDesc('created_at')->limit(15),
                'match.events.team', 'match.events.player', 'match.events.assistPlayer',
            ])
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();

        return TournamentLiveFixtureResource::collection($fixtures);
    }

    public function teams(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $teams = $tournament->tournamentTeams()
            ->with(['team', 'group'])
            ->get();

        return TournamentTeamResource::collection($teams);
    }

    public function draw(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        return response()->json(['data' => $this->draw->currentDraw($tournament, $tournament->group_mode === 'free')]);
    }

    public function standings(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        return response()->json(['data' => $this->standings->standings($tournament)]);
    }

    public function bracket(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        return response()->json(['data' => $this->bracket->bracket($tournament)]);
    }

    public function statistics(Request $request, string $tournament): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        return response()->json(['data' => $this->statistics->statistics($tournament)]);
    }

    /**
     * Read-only single-match detail (used when opening a fixture/result).
     */
    public function matchDetail(Request $request, string $tournament, string $match): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        $match = FootballMatch::query()
            ->with(['homeTeam:id,name,logo_path', 'awayTeam:id,name,logo_path'])
            ->whereKey((int) $match)
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->first();

        abort_unless($match instanceof FootballMatch, 404);

        $fixture = Fixture::query()
            ->where('match_id', $match->id)
            ->with(['round', 'group', 'stadium:id,name'])
            ->first();

        $events = MatchEvent::query()
            ->where('match_id', $match->id)
            ->with(['team:id,name', 'player:id,name,number', 'assistPlayer:id,name,number'])
            ->orderBy('minute')
            ->orderBy('id')
            ->get();

        $playerPenalties = $match->playerPenalties()
            ->where('status', PlayerPenalty::STATUS_ACTIVE)
            ->with(['player:id,name,number'])
            ->orderBy('id')
            ->get()
            ->map(fn (PlayerPenalty $p) => [
                'id' => $p->id,
                'player' => $p->player ? ['id' => $p->player->id, 'name' => $p->player->name, 'number' => $p->player->number] : null,
                'team_id' => $p->team_id,
                'start_minute' => $p->start_minute,
                'end_minute' => $p->end_minute,
                'duration_minutes' => $p->duration_minutes,
            ]);

        $penaltyAwards = $match->penaltyAwards()
            ->whereIn('status', [PenaltyAward::STATUS_CONVERTED, PenaltyAward::STATUS_MISSED, PenaltyAward::STATUS_SAVED])
            ->with(['awardedToTeam:id,name'])
            ->orderBy('id')
            ->get()
            ->map(fn (PenaltyAward $a) => [
                'id' => $a->id,
                'team_id' => $a->awarded_to_team_id,
                'team_name' => $a->awardedToTeam?->name,
                'status' => $a->status,
                'minute' => $a->minute,
                'half' => $a->half,
            ]);

        return response()->json(['data' => [
            'id' => $match->id,
            'status' => $match->status?->value,
            'is_live' => $match->status instanceof MatchStatus && $match->status->isLive(),
            'is_finished' => $match->isFinished(),
            'current_period' => $match->current_period,
            'current_minute' => $match->current_minute,
            'home_team' => $match->homeTeam ? [
                'id' => $match->homeTeam->id,
                'name' => $match->homeTeam->name,
                'logo_url' => $match->homeTeam->logo_url,
            ] : null,
            'away_team' => $match->awayTeam ? [
                'id' => $match->awayTeam->id,
                'name' => $match->awayTeam->name,
                'logo_url' => $match->awayTeam->logo_url,
            ] : null,
            'home_score' => $match->home_score,
            'away_score' => $match->away_score,
            'home_penalties' => $match->home_penalties,
            'away_penalties' => $match->away_penalties,
            'extra_time' => (bool) $match->extra_time,
            'winner_team_id' => $match->winner_team_id,
            'stadium' => $fixture?->stadium ? [
                'id' => $fixture->stadium->id,
                'name' => $fixture->stadium->name,
            ] : null,
            'round' => $fixture?->round ? [
                'id' => $fixture->round->id,
                'name' => $fixture->round->name,
                'stage' => $fixture->round->stage?->value,
            ] : null,
            'group' => $fixture?->group ? [
                'id' => $fixture->group->id,
                'name' => $fixture->group->name,
            ] : null,
            'scheduled_at' => $fixture?->scheduled_at?->toIso8601String(),
            'started_at' => $match->started_at?->toIso8601String(),
            'ended_at' => $match->ended_at?->toIso8601String(),
            'events' => EventResource::collection($events),
            'player_penalties' => $playerPenalties,
            'penalty_awards' => $penaltyAwards,
        ]]);
    }

    public function news(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $news = TournamentNews::query()
            ->where('tournament_id', $tournament->id)
            ->where('status', TournamentNews::STATUS_PUBLISHED)
            ->where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();

        return TournamentNewsResource::collection($news);
    }

    public function newsDetail(Request $request, string $tournament, string $news): JsonResponse
    {
        $tournament = $this->resolveTournament($tournament);

        $item = TournamentNews::query()
            ->where('tournament_id', $tournament->id)
            ->whereKey((int) $news)
            ->where('status', TournamentNews::STATUS_PUBLISHED)
            ->where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->first();

        abort_unless($item instanceof TournamentNews, 404);

        return response()->json(['data' => new TournamentNewsResource($item)]);
    }

    public function gallery(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $images = TournamentGalleryImage::query()
            ->where('tournament_id', $tournament->id)
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();

        return TournamentGalleryImageResource::collection($images);
    }

    public function sponsors(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $sponsors = $tournament->sponsors()
            ->publicVisible()
            ->with('advertiser:id,logo_path')
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();

        return TournamentSponsorResource::collection($sponsors);
    }

    public function partners(Request $request, string $tournament): AnonymousResourceCollection
    {
        $tournament = $this->resolveTournament($tournament);

        $partners = $tournament->partners()
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();

        return TournamentPartnerResource::collection($partners);
    }

    private function resolveTournament(string $key): Tournament
    {
        $cleanKey = trim($key);
        $decodedKey = trim(rawurldecode($key));
        $tournament = is_numeric($cleanKey)
            ? Tournament::query()->whereKey((int) $cleanKey)->first()
            : Tournament::query()
                ->where('slug', $cleanKey)
                ->orWhere('slug', $decodedKey)
                ->orWhere('uuid', $cleanKey)
                ->orWhere('name', $cleanKey)
                ->orWhere('name', $decodedKey)
                ->first();

        abort_unless($tournament instanceof Tournament, 404, 'البطولة غير موجودة');
        $this->abortIfPrivate($tournament);

        return $tournament;
    }

    private function abortIfPrivate(Tournament $tournament): void
    {
        $user = request()->user();
        if ($user && ($user->role === 'admin' || (int) $user->id === (int) $tournament->organizer_id)) {
            return;
        }

        if ($tournament->isHidden()) {
            abort(404, 'البطولة غير متاحة حالياً');
        }
    }
}
