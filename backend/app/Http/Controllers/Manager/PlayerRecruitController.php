<?php

namespace App\Http\Controllers\Manager;

use App\Domains\Invitation\Services\PlayerInvitationService;
use App\Domains\Match\Models\MatchRequest;
use App\Domains\Match\Models\PlayerMatchRequest;
use App\Domains\Match\Services\PlayerMatchGuard;
use App\Domains\Notification\Services\NotificationService;
use App\Domains\Player\Models\PlayerProfile;
use App\Domains\Shared\Base\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlayerRecruitController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $request->validate([
            'city' => 'nullable|string|max:255',
            'position' => 'nullable|in:goalkeeper,defender,midfielder,forward',
            'skill_level' => 'nullable|in:beginner,amateur,semi_pro,pro',
            'search' => 'nullable|string|max:255',
        ]);

        $query = PlayerProfile::with('user')
            ->whereHas('user', function ($q) {
                $q->where('role', 'player')->where('status', 'approved');
            });

        if ($request->filled('city')) {
            $query->where('city', $request->query('city'));
        }

        if ($request->filled('position')) {
            $query->where('position', $request->query('position'));
        }

        if ($request->filled('skill_level')) {
            $query->where('skill_level', $request->query('skill_level'));
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%");
            });
        }

        $players = $query
            ->orderByDesc('points')
            ->paginate(20);

        // Phone only when the player made contact details public.
        $players->getCollection()->transform(fn ($p) => tap($p, fn ($x) => $x->contact_visibility === PlayerProfile::CONTACT_VISIBILITY_PUBLIC ? $x->user?->makeVisible('phone') : null));

        return response()->json([
            'players' => $players->items(),
            'current_page' => $players->currentPage(),
            'last_page' => $players->lastPage(),
            'per_page' => $players->perPage(),
            'total' => $players->total(),
        ]);
    }

    public function invite(Request $request, int $playerId): JsonResponse
    {
        $user = $request->user();

        if (! $user->team) {
            return response()->json(['message' => 'يجب إنشاء ملف الفريق أولاً'], 422);
        }

        $validated = $request->validate([
            'match_request_id' => 'required|exists:match_requests,id',
            'message' => 'nullable|string|max:'.(int) config('invitations.note_max_length'),
        ]);

        User::query()->where('role', 'player')->where('status', 'approved')->findOrFail($playerId);

        // Same checks as the batch call-up: ownership, consent, availability, duplicates, quota.
        $service = app(PlayerInvitationService::class);
        $match = $service->matchFor($user, (int) $validated['match_request_id']);
        $result = $service->send($user, $match, [$playerId], $validated['message'] ?? null, null);

        if ($result['sent'] === []) {
            return response()->json(['message' => $result['skipped'][$playerId] ?? 'تعذر إرسال الدعوة'], 409);
        }

        return response()->json([
            'message' => 'تم إرسال الدعوة للاعب بنجاح',
            'request' => PlayerMatchRequest::find($result['sent'][0]),
        ], 201);
    }

    public function applicants(Request $request, int $matchId): JsonResponse
    {
        $user = $request->user();

        if (! $user->team) {
            return response()->json(['message' => 'يجب إنشاء ملف الفريق أولاً'], 422);
        }

        $match = MatchRequest::where('id', $matchId)
            ->where('host_team_id', $user->team->id)
            ->firstOrFail();

        $applications = PlayerMatchRequest::with('player.playerProfile')
            ->where('match_request_id', $matchId)
            ->orderBy('created_at', 'asc')
            ->get();

        // Phone only when the player made contact details public.
        $applications->transform(fn ($app) => tap($app, fn ($x) => $x->player?->playerProfile?->contact_visibility === PlayerProfile::CONTACT_VISIBILITY_PUBLIC ? $x->player->makeVisible('phone') : null));

        return response()->json([
            'match_request' => $match->load(['hostTeam', 'stadium']),
            'applications' => $applications,
        ]);
    }

    public function respond(Request $request, int $applicationId): JsonResponse
    {
        $user = $request->user();

        if (! $user->team) {
            return response()->json(['message' => 'يجب إنشاء ملف الفريق أولاً'], 422);
        }

        $validated = $request->validate([
            'action' => 'required|in:accept,decline',
        ]);

        $application = PlayerMatchRequest::with('matchRequest.hostTeam')
            ->where('type', 'apply')
            ->findOrFail($applicationId);

        $match = $application->matchRequest;

        if ($match->host_team_id !== $user->team->id) {
            return response()->json(['message' => 'لا يمكنك الرد على هذا الطلب'], 403);
        }

        if ($application->status !== 'pending') {
            return response()->json(['message' => 'هذا الطلب لم يعد متاحاً'], 400);
        }

        if ($validated['action'] === 'decline') {
            $application->update(['status' => 'declined']);

            $this->notifyPlayer($application->player_id, 'player_application_declined', 'تم رفض طلبك', 'عذراً، تم رفض طلب الانضمام الخاص بك');

            return response()->json([
                'message' => 'تم رفض الطلب',
                'application' => $application,
            ]);
        }

        return DB::transaction(function () use ($application, $match) {
            $match = MatchRequest::with('hostTeam')->lockForUpdate()->find($match->id);

            if ($match->status !== 'open') {
                return response()->json(['message' => 'هذه المباراة لم تعد متاحة'], 400);
            }

            if ($match->needs_players) {
                if (PlayerMatchGuard::isFull($match)) {
                    return response()->json(['message' => 'اكتمل عدد اللاعبين المطلوب لهذه المباراة'], 422);
                }

                if (PlayerMatchGuard::hasTimeConflict($application->player_id, $match)) {
                    return response()->json(['message' => 'اللاعب مرتبط بمباراة أخرى في نفس التوقيت'], 422);
                }

                $application->update(['status' => 'accepted']);

                $this->notifyPlayer($application->player_id, 'player_application_accepted', 'تم قبول طلبك', "تم قبول طلبك للانضمام لمباراة فريق {$match->hostTeam->name}");

                return response()->json([
                    'message' => 'تم قبول اللاعب بنجاح',
                    'application' => $application->fresh(),
                    'match_request' => $match->load(['hostTeam', 'stadium']),
                ]);
            }

            if (! empty($match->mercenary_player_id)) {
                return response()->json(['message' => 'تم اختيار لاعب آخر لهذه المباراة'], 400);
            }

            $application->update(['status' => 'accepted']);
            $match->update([
                'mercenary_player_id' => $application->player_id,
                'status' => 'accepted',
            ]);

            PlayerMatchRequest::where('match_request_id', $match->id)
                ->where('player_id', '!=', $application->player_id)
                ->where('status', 'pending')
                ->update(['status' => 'declined']);

            $this->notifyPlayer($application->player_id, 'player_application_accepted', 'تم قبول طلبك', "تم قبول طلبك للانضمام لمباراة فريق {$match->hostTeam->name}");

            return response()->json([
                'message' => 'تم قبول اللاعب بنجاح',
                'application' => $application->fresh(),
                'match_request' => $match->load(['hostTeam', 'stadium']),
            ]);
        });
    }

    private function notifyPlayer(int $playerId, string $type, string $title, string $body): void
    {
        NotificationService::push($playerId, $type, $title, $body, [], '/player/applications');
    }
}
