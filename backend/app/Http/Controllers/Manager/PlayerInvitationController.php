<?php

namespace App\Http\Controllers\Manager;

use App\Domains\Invitation\Services\PlayerInvitationService;
use App\Domains\Match\Models\MatchRequest;
use App\Domains\Match\Models\PlayerMatchRequest;
use App\Domains\Shared\Base\Controller;
use App\Http\Requests\Invitation\SendPlayerInvitationsRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/** Manager side of player call-ups. */
class PlayerInvitationController extends Controller
{
    public function __construct(private readonly PlayerInvitationService $service) {}

    /** Open match requests of the manager's teams, to pick the invitation context. */
    public function matches(Request $request): JsonResponse
    {
        $matches = MatchRequest::query()
            ->with(['hostTeam', 'stadium'])
            ->whereHas('hostTeam', fn ($q) => $q->where('manager_id', $request->user()->id))
            ->where('status', 'open')
            ->where(fn ($q) => $q->whereNull('match_datetime')->orWhere('match_datetime', '>', now()))
            ->orderBy('match_datetime')
            ->limit(50)
            ->get();

        return response()->json(['data' => $matches->map(fn ($m) => $this->service->presentMatch($m))->values()]);
    }

    public function discover(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'match_request_id' => 'required|integer',
            'city' => 'nullable|string|max:120',
            'position' => 'nullable|in:goalkeeper,defender,midfielder,forward',
            'search' => 'nullable|string|max:120',
            'favorites' => 'nullable|boolean',
        ]);

        $match = $this->service->matchFor($request->user(), (int) $filters['match_request_id']);
        $page = $this->service->discover($request->user(), $match, $filters);

        return response()->json([
            'data' => $page->items(),
            'meta' => [
                'city' => $filters['city'] ?? $match->hostTeam?->city,
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function send(SendPlayerInvitationsRequest $request): JsonResponse
    {
        $data = $request->validated();
        $match = $this->service->matchFor($request->user(), (int) $data['match_request_id']);

        $result = $this->service->send(
            $request->user(),
            $match,
            $data['player_ids'],
            isset($data['message']) ? trim($data['message']) : null,
            isset($data['expires_at']) ? Carbon::parse($data['expires_at']) : null,
        );

        return response()->json(['data' => $result], $result['sent'] === [] ? 422 : 201);
    }

    public function track(Request $request, int $matchRequestId): JsonResponse
    {
        $match = $this->service->matchFor($request->user(), $matchRequestId);

        return response()->json(['data' => $this->service->track($match)]);
    }

    /** Every call-up the manager sent, newest first. */
    public function outgoing(Request $request): JsonResponse
    {
        $page = PlayerMatchRequest::query()
            ->with('player:id,name,avatar_path,avatar_thumbnail_path,avatar_color', 'player.playerProfile:id,user_id,photo_path,position,city', 'matchRequest.hostTeam', 'matchRequest.stadium')
            ->where('type', 'invite')
            ->whereHas('matchRequest.hostTeam', fn ($q) => $q->where('manager_id', $request->user()->id))
            ->orderByDesc('created_at')
            ->paginate(20);

        return response()->json([
            'data' => collect($page->items())->map(fn ($row) => $this->service->present($row, true) + [
                'match' => $row->matchRequest ? $this->service->presentMatch($row->matchRequest) : null,
            ])->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $invitation = $this->service->cancel($request->user(), PlayerMatchRequest::findOrFail($id));

        return response()->json(['data' => $this->service->present($invitation, true)]);
    }

    public function remind(Request $request, int $id): JsonResponse
    {
        $invitation = $this->service->remind($request->user(), PlayerMatchRequest::findOrFail($id));

        return response()->json(['data' => $this->service->present($invitation, true)]);
    }

    public function favorite(Request $request, int $playerId): JsonResponse
    {
        $on = $request->isMethod('post');

        return response()->json(['data' => ['is_favorite' => $this->service->toggleFavorite($request->user(), $playerId, $on)]]);
    }
}
