<?php

namespace App\Http\Controllers\Committee;

use App\Domains\Invitation\Services\TournamentInvitationService;
use App\Domains\Shared\Base\Controller;
use App\Domains\Tournament\Models\Tournament;
use App\Http\Requests\Invitation\SendTournamentInvitationsRequest;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/** Committee side of tournament invitations. Only the tournament organizer (TournamentPolicy::manage). */
class TournamentInvitationController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private readonly TournamentInvitationService $service) {}

    public function discover(Request $request, Tournament $tournament): JsonResponse
    {
        $this->authorize('manage', $tournament);

        $filters = $request->validate([
            'city' => 'required|string|max:120',
            'search' => 'nullable|string|max:120',
            'favorites' => 'nullable|boolean',
            'not_invited' => 'nullable|boolean',
        ]);

        $page = $this->service->discover($request->user(), $tournament, $filters);

        return response()->json([
            'data' => $page->items(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function send(SendTournamentInvitationsRequest $request, Tournament $tournament): JsonResponse
    {
        $this->authorize('manage', $tournament);
        $data = $request->validated();

        $result = $this->service->send(
            $request->user(),
            $tournament,
            $data['team_ids'],
            isset($data['message']) ? trim($data['message']) : null,
            isset($data['expires_at']) ? Carbon::parse($data['expires_at']) : null,
        );

        return response()->json(['data' => $result], $result['sent'] === [] ? 422 : 201);
    }

    public function index(Request $request, Tournament $tournament): JsonResponse
    {
        $this->authorize('manage', $tournament);

        return response()->json(['data' => $this->service->track($tournament)]);
    }

    /** All invitations of every tournament this committee user organizes. */
    public function outgoing(Request $request): JsonResponse
    {
        $state = $request->validate(['state' => 'nullable|in:pending,accepted,declined,expired,cancelled'])['state'] ?? null;
        $page = $this->service->outgoing($request->user(), $state);

        return response()->json([
            'data' => $page->items(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function cancel(Request $request, Tournament $tournament, int $invitation): JsonResponse
    {
        $this->authorize('manage', $tournament);
        $row = $this->service->cancel($tournament, $invitation);

        return response()->json(['data' => $this->service->present($row->load('team.manager:id,name'), true)]);
    }

    public function remind(Request $request, Tournament $tournament, int $invitation): JsonResponse
    {
        $this->authorize('manage', $tournament);
        $row = $this->service->remind($tournament, $invitation);

        return response()->json(['data' => $this->service->present($row->load('team.manager:id,name'), true)]);
    }

    public function favorite(Request $request, int $teamId): JsonResponse
    {
        $on = $request->isMethod('post');

        return response()->json(['data' => ['is_favorite' => $this->service->toggleFavorite($request->user(), $teamId, $on)]]);
    }
}
