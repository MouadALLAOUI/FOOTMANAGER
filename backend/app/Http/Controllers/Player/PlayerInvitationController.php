<?php

namespace App\Http\Controllers\Player;

use App\Domains\Invitation\Services\PlayerInvitationService;
use App\Domains\Match\Models\PlayerMatchRequest;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Player side of call-ups: list and open. Answering stays on the existing
 * PUT /player/applications/{id}/respond, which applies the join-the-match rules.
 */
class PlayerInvitationController extends Controller
{
    public function __construct(private readonly PlayerInvitationService $service) {}

    public function index(Request $request): JsonResponse
    {
        $state = $request->validate(['state' => 'nullable|in:pending,accepted,declined,expired,cancelled'])['state'] ?? null;
        $now = now();

        $query = PlayerMatchRequest::query()
            ->with('matchRequest.hostTeam', 'matchRequest.stadium', 'inviter:id,name')
            ->where('player_id', $request->user()->id)
            ->where('type', 'invite');

        match ($state) {
            'pending' => $query->where('status', 'pending')
                ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $now)),
            'expired' => $query->where('status', 'pending')->where('expires_at', '<=', $now),
            'accepted', 'declined', 'cancelled' => $query->where('status', $state),
            default => null,
        };

        $page = $query->orderByDesc('created_at')->paginate(20);

        return response()->json([
            'data' => collect($page->items())->map(fn ($row) => $this->presentForPlayer($row))->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $invitation = PlayerMatchRequest::query()
            ->with('matchRequest.hostTeam', 'matchRequest.stadium', 'inviter:id,name')
            ->where('player_id', $request->user()->id)
            ->where('type', 'invite')
            ->findOrFail($id);

        $this->service->markViewed($invitation);

        return response()->json(['data' => $this->presentForPlayer($invitation)]);
    }

    private function presentForPlayer(PlayerMatchRequest $row): array
    {
        return $this->service->present($row) + ['sender_name' => $row->inviter?->name];
    }
}
