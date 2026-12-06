<?php

namespace App\Domains\Invitation\Services;

use App\Domains\Invitation\Models\TournamentInvitation;
use App\Domains\Invitation\Support\InvitationState;
use App\Domains\Notification\Services\NotificationService;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Social\Models\Favorite;
use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * A tournament organizer invites teams (through their managers).
 * ACCEPTING IS INTEREST ONLY: nothing here writes to tournament_teams.
 * Official registration stays in TournamentRegistrationService and its approval rules.
 */
class TournamentInvitationService
{
    /** Tournament states in which the committee may still invite. */
    private const INVITABLE = [Tournament::STATUS_DRAFT, Tournament::STATUS_OPEN_FOR_REGISTRATION];

    /** Registration rows that already make an invitation pointless. */
    private const ACTIVE_REGISTRATION = [TournamentTeam::STATUS_PENDING, TournamentTeam::STATUS_REGISTERED];

    public function discover(User $committee, Tournament $tournament, array $filters): LengthAwarePaginator
    {
        $city = trim((string) ($filters['city'] ?? ''));
        if ($city === '') {
            throw new DomainException('حدد المدينة للبحث عن الفرق', 422);
        }

        $favoriteIds = $this->favoriteTeamIds($committee);
        $registered = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->whereIn('status', self::ACTIVE_REGISTRATION)
            ->pluck('team_id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $invited = TournamentInvitation::query()
            ->where('tournament_id', $tournament->id)
            ->get(['team_id', 'status', 'expires_at', 'viewed_at'])
            ->keyBy('team_id');

        $query = Team::query()
            ->with('manager:id,name,status,role,accepts_tournament_invitations')
            ->where('city', $city)
            ->where('visibility', 'public')
            ->whereNotNull('manager_id')
            ->whereHas('manager', fn ($q) => $q->where('role', 'manager')
                ->where('status', 'approved')
                ->where('accepts_tournament_invitations', true));

        if (! empty($filters['search'])) {
            $search = str_replace(['%', '_'], ['\%', '\_'], (string) $filters['search']);
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")
                ->orWhereHas('manager', fn ($m) => $m->where('name', 'like', "%{$search}%")));
        }
        if (! empty($filters['favorites'])) {
            $query->whereIn('id', $favoriteIds ?: [0]);
        }
        if (! empty($filters['not_invited'])) {
            $query->whereNotIn('id', $invited->keys()->all() ?: [0]);
        }

        $page = $query->orderBy('name')->paginate(20);

        $page->setCollection($page->getCollection()->map(function (Team $team) use ($favoriteIds, $registered, $invited) {
            $reason = null;
            $previous = $invited->get($team->id);
            if (in_array((int) $team->id, $registered, true)) {
                $reason = 'الفريق مسجل أو طلب التسجيل';
            } elseif ($previous && in_array(InvitationState::of($previous), [InvitationState::SENT, InvitationState::VIEWED, InvitationState::ACCEPTED], true)) {
                $reason = 'تمت دعوة الفريق';
            } elseif ($previous && InvitationState::of($previous) === InvitationState::DECLINED) {
                $reason = 'اعتذر الفريق عن الدعوة';
            }

            return [
                'id' => (int) $team->id,
                'name' => $team->name,
                'logo_url' => $team->logo_url,
                'city' => $team->city,
                'category' => $team->category,
                'manager_name' => $team->manager?->name,
                'is_favorite' => in_array((int) $team->id, $favoriteIds, true),
                'previous_state' => $previous ? InvitationState::of($previous) : null,
                'can_invite' => $reason === null,
                'reason' => $reason,
            ];
        }));

        return $page;
    }

    /** @return array{sent: int[], skipped: array<int, string>} */
    public function send(User $committee, Tournament $tournament, array $teamIds, ?string $message, ?Carbon $expiresAt): array
    {
        if ($tournament->isHidden() || ! in_array($tournament->status, self::INVITABLE, true)) {
            throw new DomainException('لا يمكن إرسال دعوات لهذه البطولة في حالتها الحالية', 422);
        }
        if ($tournament->registrationWindowPassed()) {
            throw new DomainException('انتهى أجل التسجيل في هذه البطولة', 422);
        }
        if (count($teamIds) > (int) config('invitations.max_per_batch')) {
            throw new DomainException('عدد المدعوين في مرة واحدة كبير جداً', 422);
        }
        if (InvitationQuota::sentInLastDay((int) $committee->id) + count($teamIds) > (int) config('invitations.max_per_day')) {
            throw new DomainException('تم بلوغ الحد اليومي لإرسال الدعوات', 429);
        }

        $expiresAt ??= $tournament->registration_end_at
            ? Carbon::parse($tournament->registration_end_at)
            : now()->addHours((int) config('invitations.default_ttl_hours'));
        if ($tournament->registration_end_at && $expiresAt->greaterThan($tournament->registration_end_at)) {
            $expiresAt = Carbon::parse($tournament->registration_end_at);
        }

        $teams = Team::query()
            ->whereIn('id', $teamIds)
            ->where('visibility', 'public')
            ->whereHas('manager', fn ($q) => $q->where('role', 'manager')
                ->where('status', 'approved')
                ->where('accepts_tournament_invitations', true))
            ->get(['id', 'name', 'manager_id'])
            ->keyBy('id');
        $registered = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->whereIn('status', self::ACTIVE_REGISTRATION)
            ->pluck('team_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $sent = [];
        $skipped = [];

        foreach (array_unique(array_map('intval', $teamIds)) as $teamId) {
            $team = $teams->get($teamId);
            if (! $team) {
                $skipped[$teamId] = 'الفريق لا يقبل دعوات البطولات حالياً';

                continue;
            }
            if (in_array($teamId, $registered, true)) {
                $skipped[$teamId] = 'الفريق مسجل أو طلب التسجيل';

                continue;
            }

            $invitation = DB::transaction(function () use ($tournament, $team, $committee, $message, $expiresAt, &$skipped) {
                $existing = TournamentInvitation::query()
                    ->where('tournament_id', $tournament->id)
                    ->where('team_id', $team->id)
                    ->lockForUpdate()
                    ->first();

                // Reopen only when there was never an answer (cancelled or expired).
                if ($existing && ! in_array(InvitationState::of($existing), [InvitationState::CANCELLED, InvitationState::EXPIRED], true)) {
                    $skipped[$team->id] = 'تمت دعوة الفريق من قبل';

                    return null;
                }

                $values = [
                    'recipient_id' => $team->manager_id,
                    'sender_id' => $committee->id,
                    'message' => $message,
                    'status' => TournamentInvitation::STATUS_SENT,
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

                return TournamentInvitation::create($values + [
                    'tournament_id' => $tournament->id,
                    'team_id' => $team->id,
                ]);
            });

            if (! $invitation) {
                continue;
            }

            $this->notify($invitation, (int) $invitation->recipient_id, 'tournament_invitation_received',
                'دعوة للمشاركة في بطولة', "دعيت فريقك {$team->name} للمشاركة في {$tournament->name}");
            $sent[] = (int) $invitation->id;
        }

        return ['sent' => $sent, 'skipped' => $skipped];
    }

    public function track(Tournament $tournament): array
    {
        $rows = TournamentInvitation::query()
            ->with('team:id,name,logo_url,logo_path,city,manager_id', 'team.manager:id,name', 'tournament')
            ->where('tournament_id', $tournament->id)
            ->orderByDesc('created_at')
            ->get();

        $registrations = $this->registrationsFor($tournament->id, $rows->pluck('team_id')->all());
        $items = $rows->map(fn (TournamentInvitation $row) => $this->present($row, true, $registrations))->values();

        $counts = array_fill_keys(['sent', 'viewed', 'accepted', 'declined', 'expired', 'cancelled'], 0);
        foreach ($items as $item) {
            $counts[$item['state']]++;
        }

        return ['counts' => $counts + ['total' => $items->count()], 'invitations' => $items];
    }

    public function incoming(User $manager, ?string $state): LengthAwarePaginator
    {
        $query = TournamentInvitation::query()
            ->with('tournament', 'team:id,name,logo_url,logo_path,city,manager_id', 'sender:id,name')
            ->where('recipient_id', $manager->id);

        $this->applyStateFilter($query, $state);

        $page = $query->orderByDesc('created_at')->paginate(20);
        $registrations = $this->registrationsForPairs($page->getCollection());
        $page->setCollection($page->getCollection()->map(fn ($row) => $this->present($row, false, $registrations)));

        return $page;
    }

    public function outgoing(User $committee, ?string $state): LengthAwarePaginator
    {
        $query = TournamentInvitation::query()
            ->with('tournament', 'team:id,name,logo_url,logo_path,city,manager_id', 'team.manager:id,name')
            ->whereHas('tournament', fn ($q) => $q->where('organizer_id', $committee->id));

        $this->applyStateFilter($query, $state);

        $page = $query->orderByDesc('created_at')->paginate(20);
        $registrations = $this->registrationsForPairs($page->getCollection());
        $page->setCollection($page->getCollection()->map(fn ($row) => $this->present($row, true, $registrations)));

        return $page;
    }

    public function forRecipient(User $manager, int $id): TournamentInvitation
    {
        $invitation = TournamentInvitation::query()
            ->with('tournament', 'team:id,name,logo_url,logo_path,city,manager_id', 'sender:id,name')
            ->where('recipient_id', $manager->id)
            ->findOrFail($id);

        if (! $invitation->viewed_at && InvitationState::isOpen($invitation)) {
            $invitation->forceFill(['viewed_at' => now()])->save();
        }

        return $invitation;
    }

    public function respond(User $manager, int $id, bool $accept): TournamentInvitation
    {
        $invitation = DB::transaction(function () use ($manager, $id, $accept) {
            $invitation = TournamentInvitation::query()
                ->with('tournament', 'team')
                ->where('recipient_id', $manager->id)
                ->lockForUpdate()
                ->findOrFail($id);

            if (! InvitationState::isOpen($invitation)) {
                throw new DomainException('هذه الدعوة لم تعد متاحة للرد', 409);
            }
            // The manager must still run this team at answer time.
            if ((int) $invitation->team?->manager_id !== (int) $manager->id) {
                throw new DomainException('لم تعد مسؤولاً عن هذا الفريق', 403);
            }
            if ($accept && in_array($invitation->tournament?->status, [
                Tournament::STATUS_CANCELLED, Tournament::STATUS_COMPLETED, Tournament::STATUS_IN_PROGRESS,
            ], true)) {
                throw new DomainException('لم يعد بالإمكان المشاركة في هذه البطولة', 422);
            }

            $invitation->update([
                'status' => $accept ? TournamentInvitation::STATUS_ACCEPTED : TournamentInvitation::STATUS_DECLINED,
                'responded_at' => now(),
                'viewed_at' => $invitation->viewed_at ?? now(),
            ]);

            return $invitation;
        });

        if ($invitation->sender_id) {
            $this->notify($invitation, (int) $invitation->sender_id,
                $accept ? 'tournament_invitation_accepted' : 'tournament_invitation_declined',
                $accept ? 'فريق أبدى اهتمامه بالمشاركة' : 'فريق اعتذر عن الدعوة',
                "{$invitation->team?->name} · {$invitation->tournament?->name}",
                false,
            );
        }

        return $invitation->load('sender:id,name');
    }

    public function cancel(Tournament $tournament, int $id): TournamentInvitation
    {
        return DB::transaction(function () use ($tournament, $id) {
            $invitation = TournamentInvitation::query()
                ->with('tournament', 'team')
                ->where('tournament_id', $tournament->id)
                ->lockForUpdate()
                ->findOrFail($id);

            if (! InvitationState::isOpen($invitation)) {
                throw new DomainException('لا يمكن إلغاء دعوة تمت الإجابة عنها أو انتهت', 409);
            }

            $invitation->update(['status' => TournamentInvitation::STATUS_CANCELLED, 'cancelled_at' => now()]);
            $this->notify($invitation, (int) $invitation->recipient_id, 'invitation_cancelled', 'تم إلغاء الدعوة',
                "ألغت اللجنة دعوة {$invitation->team?->name} إلى {$tournament->name}");

            return $invitation;
        });
    }

    public function remind(Tournament $tournament, int $id): TournamentInvitation
    {
        $invitation = TournamentInvitation::query()
            ->with('tournament', 'team')
            ->where('tournament_id', $tournament->id)
            ->findOrFail($id);

        if (! $this->reminderAllowed($invitation)) {
            throw new DomainException('لا يمكن التذكير بهذه الدعوة الآن', 429);
        }

        $invitation->update(['reminder_count' => $invitation->reminder_count + 1, 'last_reminded_at' => now()]);
        $this->notify($invitation, (int) $invitation->recipient_id, 'invitation_reminder', 'تذكير بدعوة بطولة',
            "اللجنة تنتظر ردك على دعوة {$tournament->name}");

        return $invitation;
    }

    public function toggleFavorite(User $committee, int $teamId, bool $on): bool
    {
        Team::query()->findOrFail($teamId);

        if ($on) {
            Favorite::query()->firstOrCreate([
                'user_id' => $committee->id,
                'favoritable_type' => 'team',
                'favoritable_id' => $teamId,
            ]);
        } else {
            Favorite::query()
                ->where('user_id', $committee->id)
                ->where('favoritable_type', 'team')
                ->where('favoritable_id', $teamId)
                ->delete();
        }

        return $on;
    }

    /**
     * @param  array<string, string>  $registrations  "tournament:team" => registration status
     */
    public function present(TournamentInvitation $row, bool $forSender, array $registrations = []): array
    {
        $tournament = $row->tournament;
        $state = InvitationState::of($row);
        $registration = $registrations["{$row->tournament_id}:{$row->team_id}"] ?? null;
        $canRegister = (bool) $tournament?->canRegister();

        $data = [
            'id' => (int) $row->id,
            'kind' => 'tournament_team',
            'state' => $state,
            'message' => $row->message,
            'created_at' => $row->created_at?->toIso8601String(),
            'expires_at' => $row->expires_at?->toIso8601String(),
            'viewed_at' => $row->viewed_at?->toIso8601String(),
            'responded_at' => $row->responded_at?->toIso8601String(),
            'reminder_count' => (int) $row->reminder_count,
            'tournament' => $tournament ? [
                'id' => (int) $tournament->id,
                'name' => $tournament->name,
                'logo_url' => $tournament->logo_url,
                'cover_url' => $tournament->cover_url,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date ? Carbon::parse($tournament->start_date)->toDateString() : null,
                'tournament_format' => $tournament->tournament_format,
                'status' => $tournament->status,
                'registration_end_at' => $tournament->registration_end_at?->toIso8601String(),
                'registration_fee' => $tournament->registration_fee,
            ] : null,
            'team' => $row->team ? [
                'id' => (int) $row->team->id,
                'name' => $row->team->name,
                'logo_url' => $row->team->logo_url,
                'city' => $row->team->city,
            ] : null,
            // Interest and registration are two separate things.
            'registration' => [
                'status' => $registration ?? 'not_started',
                'can_register' => $canRegister,
                'next_action' => $state === InvitationState::ACCEPTED && $registration === null
                    ? ($canRegister ? 'register' : 'registration_closed')
                    : null,
            ],
        ];

        if ($forSender) {
            $data['manager_name'] = $row->team?->manager?->name;
            $data['dispatch_status'] = $row->dispatch_status;
            $data['can_remind'] = $this->reminderAllowed($row);
        } else {
            $data['sender_name'] = $row->sender?->name;
        }

        return $data;
    }

    /** @return int[] */
    private function favoriteTeamIds(User $user): array
    {
        return Favorite::query()
            ->where('user_id', $user->id)
            ->where('favoritable_type', 'team')
            ->pluck('favoritable_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    private function registrationsFor(int $tournamentId, array $teamIds): array
    {
        return TournamentTeam::query()
            ->where('tournament_id', $tournamentId)
            ->whereIn('team_id', $teamIds ?: [0])
            ->get(['tournament_id', 'team_id', 'status'])
            ->mapWithKeys(fn ($r) => ["{$r->tournament_id}:{$r->team_id}" => $r->status])
            ->all();
    }

    private function registrationsForPairs($rows): array
    {
        if ($rows->isEmpty()) {
            return [];
        }

        return TournamentTeam::query()
            ->whereIn('tournament_id', $rows->pluck('tournament_id')->unique()->all())
            ->whereIn('team_id', $rows->pluck('team_id')->unique()->all())
            ->get(['tournament_id', 'team_id', 'status'])
            ->mapWithKeys(fn ($r) => ["{$r->tournament_id}:{$r->team_id}" => $r->status])
            ->all();
    }

    private function applyStateFilter($query, ?string $state): void
    {
        $now = now();

        match ($state) {
            'pending' => $query->where('status', TournamentInvitation::STATUS_SENT)
                ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $now)),
            'accepted' => $query->where('status', TournamentInvitation::STATUS_ACCEPTED),
            'declined' => $query->where('status', TournamentInvitation::STATUS_DECLINED),
            'expired' => $query->where('status', TournamentInvitation::STATUS_SENT)->where('expires_at', '<=', $now),
            'cancelled' => $query->where('status', TournamentInvitation::STATUS_CANCELLED),
            default => null,
        };
    }

    private function reminderAllowed(TournamentInvitation $invitation): bool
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

    private function notify(TournamentInvitation $invitation, int $userId, string $type, string $title, string $body, bool $trackDispatch = true): void
    {
        $notification = NotificationService::push(
            $userId,
            $type,
            $title,
            $body,
            ['invitation_id' => $invitation->id, 'invitation_kind' => 'tournament_team', 'tournament_id' => $invitation->tournament_id],
            "/invitations/tournament_team/{$invitation->id}",
        );

        if ($trackDispatch) {
            $invitation->forceFill(['dispatch_status' => $notification ? 'notified' : 'not_notified'])->save();
        }
    }
}
