<?php

namespace App\Domains\Invitation\Services;

use App\Domains\Invitation\Support\InvitationState;
use App\Domains\Match\Models\MatchRequest;
use App\Domains\Match\Models\PlayerMatchRequest;
use App\Domains\Notification\Services\NotificationService;
use App\Domains\Player\Models\PlayerProfile;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Social\Models\Favorite;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Player call-ups: a manager invites players to one of the team's open match requests.
 * Built on player_match_requests (type = invite); accepting keeps the existing rule
 * (the player joins the match through PlayerController::respond).
 */
class PlayerInvitationService
{
    private const UNAVAILABLE = ['vacation', 'injured', 'unavailable'];

    /** The open match request of one of the manager's teams, or a 403/404. */
    public function matchFor(User $manager, int $matchRequestId): MatchRequest
    {
        $match = MatchRequest::with(['hostTeam', 'stadium'])->findOrFail($matchRequestId);

        if (! $match->hostTeam || (int) $match->hostTeam->manager_id !== (int) $manager->id) {
            throw new DomainException('لا يمكنك دعوة لاعبين لهذه المباراة', 403);
        }

        return $match;
    }

    /**
     * Players a manager may call up, one page at a time, city-level only.
     * Hidden: private profiles, players who turned recruitment off, non-approved accounts.
     * Shown but not selectable (with a reason): unavailable or already contacted.
     */
    public function discover(User $manager, MatchRequest $match, array $filters): LengthAwarePaginator
    {
        $city = trim((string) ($filters['city'] ?? $match->hostTeam?->city ?? ''));

        if ($city === '') {
            throw new DomainException('حدد المدينة للبحث عن اللاعبين', 422);
        }

        $favoriteIds = $this->favoritePlayerIds($manager);
        $contacted = PlayerMatchRequest::query()
            ->where('match_request_id', $match->id)
            ->where('status', '!=', 'cancelled')
            ->pluck('status', 'player_id');

        $query = PlayerProfile::query()
            ->with('user:id,name,avatar_path,avatar_thumbnail_path,avatar_color,status,role')
            ->where('city', $city)
            ->where('visibility', PlayerProfile::VISIBILITY_PUBLIC)
            ->where('recruitment_available', true)
            ->where('user_id', '!=', $manager->id)
            ->whereHas('user', fn ($q) => $q->where('role', 'player')->where('status', 'approved'));

        if (! empty($filters['position'])) {
            $query->where('position', $filters['position']);
        }

        if (! empty($filters['search'])) {
            $search = str_replace(['%', '_'], ['\%', '\_'], (string) $filters['search']);
            $query->whereHas('user', fn ($q) => $q->where('name', 'like', "%{$search}%"));
        }

        if (! empty($filters['favorites'])) {
            $query->whereIn('user_id', $favoriteIds ?: [0]);
        }

        $page = $query->orderByDesc('overall_rating')->orderBy('id')->paginate(20);

        $page->setCollection($page->getCollection()->map(function (PlayerProfile $profile) use ($favoriteIds, $contacted) {
            $reason = null;
            if ($contacted->has($profile->user_id)) {
                $reason = 'تمت دعوته أو تقدم لهذه المباراة';
            } elseif (in_array($profile->availability_status, self::UNAVAILABLE, true)) {
                $reason = 'غير متاح حالياً';
            }

            return [
                'id' => (int) $profile->user_id,
                'name' => $profile->user?->name,
                'photo_url' => $profile->photo_url ?? $profile->user?->avatar_url,
                'city' => $profile->city,
                'position' => $profile->position,
                'skill_level' => $profile->skill_level,
                'availability_status' => $profile->availability_status,
                'is_favorite' => in_array((int) $profile->user_id, $favoriteIds, true),
                'can_invite' => $reason === null,
                'reason' => $reason,
            ];
        }));

        return $page;
    }

    /**
     * Invite several players at once. Each player is re-checked at send time.
     *
     * @return array{sent: int[], skipped: array<int, string>}
     */
    public function send(User $manager, MatchRequest $match, array $playerIds, ?string $message, ?Carbon $expiresAt): array
    {
        if ($match->status !== 'open') {
            throw new DomainException('هذه المباراة لم تعد مفتوحة', 422);
        }

        $this->guardDailyQuota($manager, count($playerIds));

        $expiresAt ??= now()->addHours((int) config('invitations.default_ttl_hours'));
        if ($match->match_datetime && $expiresAt->greaterThan($match->match_datetime)) {
            $expiresAt = Carbon::parse($match->match_datetime);
        }

        $eligible = PlayerProfile::query()
            ->whereIn('user_id', $playerIds)
            ->where('visibility', PlayerProfile::VISIBILITY_PUBLIC)
            ->where('recruitment_available', true)
            ->whereNotIn('availability_status', self::UNAVAILABLE)
            ->whereHas('user', fn ($q) => $q->where('role', 'player')->where('status', 'approved'))
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $sent = [];
        $skipped = [];

        foreach (array_unique($playerIds) as $playerId) {
            $playerId = (int) $playerId;

            if ($playerId === (int) $manager->id || ! in_array($playerId, $eligible, true)) {
                $skipped[$playerId] = 'اللاعب لا يقبل الدعوات حالياً';

                continue;
            }

            $invitation = DB::transaction(function () use ($playerId, $match, $manager, $message, $expiresAt, &$skipped) {
                $existing = PlayerMatchRequest::query()
                    ->where('player_id', $playerId)
                    ->where('match_request_id', $match->id)
                    ->lockForUpdate()
                    ->first();

                // Only a sender-cancelled invite may be reopened; answers are never overwritten.
                if ($existing && ! ($existing->type === 'invite' && $existing->status === 'cancelled')) {
                    $skipped[$playerId] = 'تمت دعوته أو تقدم لهذه المباراة';

                    return null;
                }

                $values = [
                    'type' => 'invite',
                    'status' => 'pending',
                    'message' => $message,
                    'invited_by' => $manager->id,
                    'expires_at' => $expiresAt,
                    'viewed_at' => null,
                    'responded_at' => null,
                    'cancelled_at' => null,
                    'reminder_count' => 0,
                    'last_reminded_at' => null,
                ];

                if ($existing) {
                    $existing->update($values);

                    return $existing;
                }

                return PlayerMatchRequest::create($values + [
                    'player_id' => $playerId,
                    'match_request_id' => $match->id,
                ]);
            });

            if (! $invitation) {
                continue;
            }

            $this->notifyPlayer($invitation, $match, 'player_invite_received', 'دعوة للمشاركة في مباراة',
                "فريق {$match->hostTeam->name} يدعوك للمشاركة في مباراته");
            $sent[] = (int) $invitation->id;
        }

        return ['sent' => $sent, 'skipped' => $skipped];
    }

    /** The manager's invitations for one match, with counts per displayed state. */
    public function track(MatchRequest $match): array
    {
        $rows = PlayerMatchRequest::query()
            ->with('player:id,name,avatar_path,avatar_thumbnail_path,avatar_color', 'player.playerProfile:id,user_id,photo_path,position,city')
            ->where('match_request_id', $match->id)
            ->where('type', 'invite')
            ->orderByDesc('created_at')
            ->get();

        $items = $rows->map(fn (PlayerMatchRequest $row) => $this->present($row, true))->values();
        $counts = array_fill_keys(['sent', 'viewed', 'accepted', 'declined', 'expired', 'cancelled'], 0);
        foreach ($items as $item) {
            $counts[$item['state']]++;
        }

        return [
            'match' => $this->presentMatch($match),
            'counts' => $counts + ['total' => $items->count()],
            'invitations' => $items,
        ];
    }

    public function cancel(User $manager, PlayerMatchRequest $invitation): PlayerMatchRequest
    {
        $this->guardOwner($manager, $invitation);

        return DB::transaction(function () use ($invitation) {
            $invitation = PlayerMatchRequest::query()->lockForUpdate()->findOrFail($invitation->id);

            if (! InvitationState::isOpen($invitation)) {
                throw new DomainException('لا يمكن إلغاء دعوة تمت الإجابة عنها أو انتهت', 409);
            }

            $invitation->update(['status' => 'cancelled', 'cancelled_at' => now()]);
            $invitation->load('matchRequest.hostTeam');
            $this->notifyPlayer($invitation, $invitation->matchRequest, 'invitation_cancelled', 'تم إلغاء الدعوة',
                "ألغى فريق {$invitation->matchRequest->hostTeam?->name} دعوته لك");

            return $invitation;
        });
    }

    public function remind(User $manager, PlayerMatchRequest $invitation): PlayerMatchRequest
    {
        $this->guardOwner($manager, $invitation);
        $this->guardReminder($invitation);

        $invitation->update(['reminder_count' => $invitation->reminder_count + 1, 'last_reminded_at' => now()]);
        $invitation->load('matchRequest.hostTeam');
        $this->notifyPlayer($invitation, $invitation->matchRequest, 'invitation_reminder', 'تذكير بدعوة',
            "فريق {$invitation->matchRequest->hostTeam?->name} ينتظر ردك على الدعوة");

        return $invitation;
    }

    /** The player opened the invitation: record it once. */
    public function markViewed(PlayerMatchRequest $invitation): void
    {
        if (! $invitation->viewed_at && InvitationState::isOpen($invitation)) {
            $invitation->forceFill(['viewed_at' => now()])->save();
        }
    }

    public function present(PlayerMatchRequest $row, bool $forManager = false): array
    {
        $data = [
            'id' => (int) $row->id,
            'kind' => 'player_match',
            'state' => InvitationState::of($row),
            'message' => $row->message,
            'created_at' => $row->created_at?->toIso8601String(),
            'expires_at' => $row->expires_at?->toIso8601String(),
            'viewed_at' => $row->viewed_at?->toIso8601String(),
            'responded_at' => $row->responded_at?->toIso8601String(),
            'reminder_count' => (int) $row->reminder_count,
            'can_remind' => $forManager && $this->reminderAllowed($row),
        ];

        if ($forManager) {
            $data['player'] = [
                'id' => (int) $row->player_id,
                'name' => $row->player?->name,
                'photo_url' => $row->player?->playerProfile?->photo_url ?? $row->player?->avatar_url,
                'position' => $row->player?->playerProfile?->position,
                'city' => $row->player?->playerProfile?->city,
            ];
            $data['dispatch_status'] = $row->dispatch_status;
        } elseif ($row->relationLoaded('matchRequest') && $row->matchRequest) {
            $data['match'] = $this->presentMatch($row->matchRequest);
        }

        return $data;
    }

    public function presentMatch(MatchRequest $match): array
    {
        return [
            'id' => (int) $match->id,
            'type' => $match->type,
            'status' => $match->status,
            'match_datetime' => $match->match_datetime ? Carbon::parse($match->match_datetime)->toIso8601String() : null,
            'player_format' => $match->player_format,
            'players_needed' => $match->players_needed,
            'players_remaining' => $match->players_remaining ?? null,
            'team' => $match->hostTeam ? [
                'id' => (int) $match->hostTeam->id,
                'name' => $match->hostTeam->name,
                'logo_url' => $match->hostTeam->logo_url,
                'city' => $match->hostTeam->city,
            ] : null,
            'stadium' => $match->stadium ? [
                'id' => (int) $match->stadium->id,
                'name' => $match->stadium->name,
                'city' => $match->stadium->city,
            ] : ($match->custom_terrain_name ? ['id' => null, 'name' => $match->custom_terrain_name, 'city' => null] : null),
        ];
    }

    /** @return int[] user ids of players this manager starred */
    public function favoritePlayerIds(User $user): array
    {
        return Favorite::query()
            ->where('user_id', $user->id)
            ->where('favoritable_type', 'user')
            ->pluck('favoritable_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    public function toggleFavorite(User $manager, int $playerId, bool $on): bool
    {
        $isPlayer = User::query()->whereKey($playerId)->where('role', 'player')->exists();
        if (! $isPlayer) {
            throw new DomainException('اللاعب غير موجود', 404);
        }

        if ($on) {
            Favorite::query()->firstOrCreate([
                'user_id' => $manager->id,
                'favoritable_type' => 'user',
                'favoritable_id' => $playerId,
            ]);
        } else {
            Favorite::query()
                ->where('user_id', $manager->id)
                ->where('favoritable_type', 'user')
                ->where('favoritable_id', $playerId)
                ->delete();
        }

        return $on;
    }

    private function notifyPlayer(PlayerMatchRequest $invitation, MatchRequest $match, string $type, string $title, string $body): void
    {
        $notification = NotificationService::push(
            (int) $invitation->player_id,
            $type,
            $title,
            $body,
            ['invitation_id' => $invitation->id, 'invitation_kind' => 'player_match', 'match_request_id' => $match->id],
            "/invitations/player_match/{$invitation->id}",
        );

        $invitation->forceFill(['dispatch_status' => $notification ? 'notified' : 'not_notified'])->save();
    }

    private function guardOwner(User $manager, PlayerMatchRequest $invitation): void
    {
        $invitation->loadMissing('matchRequest.hostTeam');

        if ($invitation->type !== 'invite' || (int) $invitation->matchRequest?->hostTeam?->manager_id !== (int) $manager->id) {
            throw new DomainException('لا يمكنك إدارة هذه الدعوة', 403);
        }
    }

    private function guardReminder(PlayerMatchRequest $invitation): void
    {
        if (! InvitationState::isOpen($invitation)) {
            throw new DomainException('لا يمكن التذكير بدعوة تمت الإجابة عنها أو انتهت', 409);
        }
        if (! $this->reminderAllowed($invitation)) {
            throw new DomainException('تم بلوغ حد التذكيرات لهذه الدعوة حالياً', 429);
        }
    }

    private function reminderAllowed(PlayerMatchRequest $invitation): bool
    {
        if (! InvitationState::isOpen($invitation)) {
            return false;
        }
        if ($invitation->reminder_count >= (int) config('invitations.max_reminders')) {
            return false;
        }

        $since = $invitation->last_reminded_at ?? $invitation->created_at;

        return $since === null || $since->lte(now()->subHours((int) config('invitations.reminder_cooldown_hours')));
    }

    private function guardDailyQuota(User $sender, int $adding): void
    {
        if ($adding > (int) config('invitations.max_per_batch')) {
            throw new DomainException('عدد المدعوين في مرة واحدة كبير جداً', 422);
        }

        $today = InvitationQuota::sentInLastDay((int) $sender->id);
        if ($today + $adding > (int) config('invitations.max_per_day')) {
            throw new DomainException('تم بلوغ الحد اليومي لإرسال الدعوات', 429);
        }
    }
}
