<?php

namespace App\Http\Controllers\Manager;

use App\Domains\Invitation\Services\TournamentInvitationService;
use App\Domains\Shared\Base\Controller;
use App\Domains\Tournament\Models\TournamentTeam;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Manager side of tournament invitations. Accepting records interest only;
 * the team is registered later through POST /manager/tournaments/{id}/register.
 */
class TournamentInvitationController extends Controller
{
    public function __construct(private readonly TournamentInvitationService $service) {}

    public function index(Request $request): JsonResponse
    {
        $state = $request->validate(['state' => 'nullable|in:pending,accepted,declined,expired,cancelled'])['state'] ?? null;
        $page = $this->service->incoming($request->user(), $state);

        return response()->json([
            'data' => $page->items(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $invitation = $this->service->forRecipient($request->user(), $id);

        return response()->json(['data' => $this->present($invitation)]);
    }

    public function accept(Request $request, int $id): JsonResponse
    {
        return response()->json(['data' => $this->present($this->service->respond($request->user(), $id, true))]);
    }

    public function decline(Request $request, int $id): JsonResponse
    {
        return response()->json(['data' => $this->present($this->service->respond($request->user(), $id, false))]);
    }

    /** Consent to tournament invitations (separate from notification preferences). */
    public function preferences(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($request->isMethod('put')) {
            $data = $request->validate(['accepts_tournament_invitations' => 'required|boolean']);
            $user->forceFill($data)->save();
        }

        return response()->json(['data' => [
            'accepts_tournament_invitations' => (bool) ($user->accepts_tournament_invitations ?? true),
        ]]);
    }

    private function present($invitation): array
    {
        $status = TournamentTeam::query()
            ->where('tournament_id', $invitation->tournament_id)
            ->where('team_id', $invitation->team_id)
            ->value('status');

        return $this->service->present(
            $invitation,
            false,
            $status ? ["{$invitation->tournament_id}:{$invitation->team_id}" => $status] : [],
        );
    }
}
