<?php

namespace App\Http\Controllers\Committee;

use App\Domains\Competition\Models\Group;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Shared\Services\ImageThumbnailService;
use App\Domains\Shared\Support\TeamCache;
use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use App\Domains\Tournament\Resources\TournamentTeamResource;
use App\Domains\Tournament\Services\TournamentRegistrationService;
use App\Http\Requests\Committee\AddTournamentTeamsRequest;
use App\Http\Requests\Committee\BulkCreateFreeTeamsRequest;
use App\Http\Requests\Committee\CreateFreeTeamRequest;
use App\Http\Requests\Committee\MoveTournamentTeamsRequest;
use App\Http\Requests\Committee\UpdateFreeTeamRequest;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TournamentTeamController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly TournamentRegistrationService $registrationService,
    ) {
    }

    public function index(Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('view', $tournament);

        $teams = $tournament->tournamentTeams()
            ->with(['team.manager', 'group'])
            ->get();

        return TournamentTeamResource::collection($teams);
    }

    public function registrations(Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('view', $tournament);

        $registrations = $tournament->allRegistrations()
            ->with(['team.manager', 'group'])
            ->latest()
            ->get();

        return TournamentTeamResource::collection($registrations);
    }

    public function store(AddTournamentTeamsRequest $request, Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $this->assertEditable($tournament);

        $teamIds = array_map('intval', $request->input('team_ids'));

        DB::transaction(function () use ($tournament, $teamIds) {
            $tournament = Tournament::query()->lockForUpdate()->findOrFail($tournament->id);

            $existing = $tournament->allRegistrations()
                ->whereIn('team_id', $teamIds)
                ->pluck('team_id');

            $newIds = array_values(array_diff($teamIds, $existing->all()));

            $this->assertCapacity($tournament, count($newIds));

            foreach ($newIds as $teamId) {
                TournamentTeam::query()->create([
                    'tournament_id' => $tournament->id,
                    'team_id' => $teamId,
                    'status' => TournamentTeam::STATUS_REGISTERED,
                    'payment_status' => $this->registrationService->initialPaymentStatus($tournament),
                ]);
            }

            $this->checkAndCloseIfFull($tournament);
        });

        return $this->teamCollection($tournament);
    }

    public function storeFree(CreateFreeTeamRequest $request, Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $this->assertEditable($tournament);

        DB::transaction(function () use ($request, $tournament) {
            $tournament = Tournament::query()->lockForUpdate()->findOrFail($tournament->id);

            $this->assertCapacity($tournament, 1);

            $name = trim($request->input('name'));

            $this->assertUniqueTeamNames($tournament, [$name]);

            $team = Team::query()->create([
                'name' => $name,
                'is_free' => true,
            ]);

            TournamentTeam::query()->create([
                'tournament_id' => $tournament->id,
                'team_id' => $team->id,
                'status' => TournamentTeam::STATUS_REGISTERED,
                'payment_status' => $this->registrationService->initialPaymentStatus($tournament),
                'contact_phone' => $request->validated('manager_phone'),
            ]);

            $this->checkAndCloseIfFull($tournament);
        });

        return $this->teamCollection($tournament);
    }

    public function storeBulkFree(BulkCreateFreeTeamsRequest $request, Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $this->assertEditable($tournament);

        $names = $request->input('names');

        DB::transaction(function () use ($tournament, $names) {
            $tournament = Tournament::query()->lockForUpdate()->findOrFail($tournament->id);

            $this->assertCapacity($tournament, count($names));

            $this->assertUniqueTeamNames($tournament, $names);

            foreach ($names as $name) {
                $team = Team::query()->create([
                    'name' => trim($name),
                    'is_free' => true,
                ]);

                TournamentTeam::query()->create([
                    'tournament_id' => $tournament->id,
                    'team_id' => $team->id,
                    'status' => TournamentTeam::STATUS_REGISTERED,
                    'payment_status' => $this->registrationService->initialPaymentStatus($tournament),
                ]);
            }

            $this->checkAndCloseIfFull($tournament);
        });

        return $this->teamCollection($tournament);
    }

    public function updateFree(UpdateFreeTeamRequest $request, Tournament $tournament, Team $team): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        if ($tournament->isCompleted() || $tournament->isCancelled()) {
            throw new DomainException('لا يمكن تعديل الفرق بعد انتهاء البطولة');
        }

        $this->assertFreeTeamBelongsToTournament($tournament, $team);
        $this->assertFreeTeam($team);

        $data = $request->validated();

        // After the first settled result only identity edits (name/logo/photo) are allowed.
        if ($tournament->hasSettledResult()) {
            $data = array_intersect_key($data, array_flip(['manager_phone', 'name', 'logo', 'remove_logo', 'logo_preset_id', 'photo', 'remove_photo']));
        }

        if (isset($data['name'])) {
            $data['name'] = trim($data['name']);
            $this->assertUniqueTeamNames($tournament, [$data['name']], $team->id);
        }

        // the phone belongs to the registration, not to the team's public record
        if (array_key_exists('manager_phone', $data)) {
            TournamentTeam::query()
                ->where('tournament_id', $tournament->id)
                ->where('team_id', $team->id)
                ->update(['contact_phone' => $data['manager_phone']]);
            unset($data['manager_phone']);
        }

        $logoFile = $data['logo'] ?? null;
        unset($data['logo']);

        if ($logoFile) {
            $this->storeFreeTeamLogo($team, $logoFile);
        } elseif (! empty($data['remove_logo'])) {
            $this->clearFreeTeamLogo($team);
        } elseif (! empty($data['logo_preset_id'])) {
            $this->applyFreeTeamLogoPreset($team, (int) $data['logo_preset_id']);
        }

        unset($data['logo_preset_id'], $data['remove_logo']);

        $photoFile = $data['photo'] ?? null;
        unset($data['photo']);

        if ($photoFile) {
            $this->storeFreeTeamPhoto($team, $photoFile);
        } elseif (! empty($data['remove_photo'])) {
            $this->clearFreeTeamPhoto($team);
        }

        unset($data['remove_photo']);

        if ($data) {
            $team->update($data);
        }

        TeamCache::flushTeam($team->id);

        return $this->teamCollection($tournament);
    }

    private function assertFreeTeamBelongsToTournament(Tournament $tournament, Team $team): void
    {
        $exists = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where('team_id', $team->id)
            ->exists();

        if (! $exists) {
            throw new DomainException('الفريق غير مسجل في هذه البطولة', 404);
        }
    }

    private function assertFreeTeam(Team $team): void
    {
        if (! $team->is_free) {
            throw new DomainException('يمكن تعديل بيانات الفرق الحرة التي أنشأتها اللجنة فقط');
        }
    }

    private function storeFreeTeamLogo(Team $team, $file): void
    {
        $this->deleteFreeTeamLogoFiles($team);

        $result = app(ImageThumbnailService::class)->storeWithThumbnail($file, 'teams/logos');

        $team->update([
            'logo_path' => $result['path'],
            'logo_thumbnail_path' => $result['thumbnail_path'],
        ]);
    }

    private function applyFreeTeamLogoPreset(Team $team, int $presetId): void
    {
        $preset = \App\Models\Preset::query()
            ->active()
            ->find($presetId);

        if (! $preset || $preset->category !== \App\Models\Preset::CATEGORY_TEAM_LOGO) {
            throw new DomainException('الشعار الجاهز المحدد غير متاح');
        }

        $this->deleteFreeTeamLogoFiles($team);

        $result = app(ImageThumbnailService::class)->copyFromPath($preset->image_path, 'teams/logos');

        $team->update([
            'logo_path' => $result['path'],
            'logo_thumbnail_path' => $result['thumbnail_path'],
        ]);
    }

    private function clearFreeTeamLogo(Team $team): void
    {
        $this->deleteFreeTeamLogoFiles($team);

        $team->update([
            'logo_path' => null,
            'logo_thumbnail_path' => null,
        ]);
    }

    private function deleteFreeTeamLogoFiles(Team $team): void
    {
        foreach ([$team->logo_path, $team->logo_thumbnail_path] as $path) {
            if ($path && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }
    }

    private function storeFreeTeamPhoto(Team $team, $file): void
    {
        $this->deleteFreeTeamPhotoFiles($team);

        $result = app(ImageThumbnailService::class)->storeWithThumbnail($file, 'teams/covers');

        $team->update([
            'cover_image_path' => $result['path'],
            'cover_thumbnail_path' => $result['thumbnail_path'],
        ]);
    }

    private function clearFreeTeamPhoto(Team $team): void
    {
        $this->deleteFreeTeamPhotoFiles($team);

        $team->update([
            'cover_image_path' => null,
            'cover_thumbnail_path' => null,
        ]);
    }

    private function deleteFreeTeamPhotoFiles(Team $team): void
    {
        foreach ([$team->cover_image_path, $team->cover_thumbnail_path] as $path) {
            if ($path && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }
    }

    public function approve(Tournament $tournament, $teamId): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $teamId = (int) $teamId;
        $activationUrl = null;
        $whatsappUrl = null;
        $managerName = null;
        $managerPhone = null;
        $teamName = null;

        DB::transaction(function () use ($tournament, $teamId, &$activationUrl, &$whatsappUrl, &$managerName, &$managerPhone, &$teamName) {
            $tournament = Tournament::query()->lockForUpdate()->findOrFail($tournament->id);

            $registration = $this->findRegistration($tournament, $teamId, TournamentTeam::STATUS_PENDING);

            $this->assertCapacity($tournament, 1);

            $registration->forceFill(['status' => TournamentTeam::STATUS_REGISTERED])->save();

            // Approve manager user & generate password / PIN reset token
            $team = Team::query()->find($teamId);
            if ($team) {
                $teamName = $team->name;
                if ($team->manager) {
                    $manager = $team->manager;
                    $managerName = $manager->name;
                    $managerPhone = $manager->phone;

                    if ($manager->status === 'pending') {
                        $manager->update(['status' => 'approved']);
                    }

                    if (! $manager->email) {
                        $manager->update([
                            'email' => 'manager_' . preg_replace('/\D/', '', $manager->phone ?: (string)$manager->id) . '@ajin9essro.com'
                        ]);
                    }
                    $token = \Illuminate\Support\Facades\Password::broker()->createToken($manager);
                    $frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:5173'), '/');
                    $activationUrl = "{$frontendUrl}/reset-password?token={$token}&email=" . urlencode($manager->email) . "&phone=" . urlencode($manager->phone ?? '');

                    $waService = app(\App\Domains\Notification\Services\WhatsAppNotificationService::class);
                    $whatsappUrl = $waService->buildTournamentApprovalMessage($tournament, $team, $manager, $activationUrl);
                }
            }

            $this->checkAndCloseIfFull($tournament);
        });

        return $this->teamCollection($tournament)->additional([
            'activation_url' => $activationUrl,
            'whatsapp_url' => $whatsappUrl,
            'manager_name' => $managerName,
            'manager_phone' => $managerPhone,
            'team_name' => $teamName,
            'message' => 'تم قبول الفريق بنجاح وتفعيل رابط تعيين الرقم السري للمسير',
        ]);
    }

    public function reject(Tournament $tournament, $teamId): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $teamId = (int) $teamId;

        $registration = $this->findRegistration($tournament, $teamId, TournamentTeam::STATUS_PENDING);

        $registration->forceFill(['status' => TournamentTeam::STATUS_REJECTED])->save();

        return $this->teamCollection($tournament);
    }

    public function markPaid(Tournament $tournament, $teamId): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $teamId = (int) $teamId;

        $registration = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where(function ($q) use ($teamId) {
                $q->where('team_id', $teamId)
                    ->orWhere('id', $teamId);
            })
            ->first();

        if (! $registration || $registration->payment_status !== TournamentTeam::PAYMENT_PENDING) {
            throw new DomainException('لا يوجد دفع معلق لهذا الفريق');
        }

        $registration->forceFill(['payment_status' => TournamentTeam::PAYMENT_COMPLETED])->save();

        return $this->teamCollection($tournament);
    }

    public function unmarkPaid(Tournament $tournament, $teamId): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $teamId = (int) $teamId;

        $registration = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where(function ($q) use ($teamId) {
                $q->where('team_id', $teamId)
                    ->orWhere('id', $teamId);
            })
            ->first();

        if (! $registration || $registration->payment_status !== TournamentTeam::PAYMENT_COMPLETED) {
            throw new DomainException('لا يوجد دفع مؤكد لهذا الفريق');
        }

        $registration->forceFill(['payment_status' => TournamentTeam::PAYMENT_PENDING])->save();

        return $this->teamCollection($tournament);
    }

    private function findRegistration(Tournament $tournament, int $teamId, string $status): TournamentTeam
    {
        $registration = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where('team_id', $teamId)
            ->where('status', $status)
            ->first();

        if (! $registration) {
            throw new DomainException('لا يوجد طلب تسجيل بهذه الحالة');
        }

        return $registration;
    }

    private function teamCollection(Tournament $tournament): AnonymousResourceCollection
    {
        return TournamentTeamResource::collection(
            $tournament->tournamentTeams()->with(['team.manager', 'group'])->get(),
        );
    }

    public function assignGroup(MoveTournamentTeamsRequest $request, Tournament $tournament): AnonymousResourceCollection
    {
        $this->authorize('manage', $tournament);

        $this->assertEditable($tournament);

        $groupId = (int) $request->input('group_id');
        $teamIds = array_map('intval', $request->input('team_ids'));

        $group = Group::query()
            ->where('competition_id', $tournament->competition_id)
            ->where('season_id', $tournament->season_id)
            ->find($groupId);

        if (! $group) {
            throw new DomainException('المجموعة غير موجودة');
        }

        DB::transaction(function () use ($tournament, $groupId, $teamIds) {
            $pivots = TournamentTeam::query()
                ->where('tournament_id', $tournament->id)
                ->whereIn('team_id', $teamIds)
                ->where('status', TournamentTeam::STATUS_REGISTERED)
                ->get();

            if ($tournament->group_mode !== 'free' && $tournament->teams_per_group > 0) {
                $alreadyInGroup = $pivots->where('group_id', $groupId)->count();
                $countInTarget = TournamentTeam::query()
                    ->where('tournament_id', $tournament->id)
                    ->where('status', TournamentTeam::STATUS_REGISTERED)
                    ->where('group_id', $groupId)
                    ->whereNotIn('team_id', $teamIds)
                    ->count();

                if ($countInTarget + $alreadyInGroup > $tournament->teams_per_group) {
                    throw new DomainException('عدد الفرق في المجموعة يتجاوز الحد المسموح');
                }
            }

            $sourceGroupIds = $pivots->pluck('group_id')->filter()->unique()->values()->all();

            $pivots->each->forceFill(['group_id' => $groupId, 'group_position' => null])->save();

            foreach (array_unique([$groupId, ...$sourceGroupIds]) as $gid) {
                $this->renumberGroup($tournament, $gid);
            }
        });

        $teams = $tournament->tournamentTeams()
            ->with(['team.manager', 'group'])
            ->get();

        return TournamentTeamResource::collection($teams);
    }

    private function renumberGroup(Tournament $tournament, int $groupId): void
    {
        TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where('status', TournamentTeam::STATUS_REGISTERED)
            ->where('group_id', $groupId)
            ->orderBy('group_position')
            ->orderBy('id')
            ->get()
            ->values()
            ->each(function (TournamentTeam $pivot, int $index) {
                $pivot->forceFill(['group_position' => $index + 1])->save();
            });
    }

    public function destroy(Tournament $tournament, $teamId): Response
    {
        $this->authorize('manage', $tournament);

        $this->assertEditable($tournament);

        if (! is_numeric($teamId) || (int) $teamId <= 0) {
            throw new DomainException('معرف الفريق غير صالح', 400);
        }

        $id = (int) $teamId;

        $tournamentTeam = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where(function ($q) use ($id) {
                $q->where('team_id', $id)
                    ->orWhere('id', $id);
            })
            ->first();

        if (! $tournamentTeam) {
            return response()->noContent();
        }

        $resolvedTeamId = $tournamentTeam->team_id;

        if ($resolvedTeamId && ($tournament->fixtures()->whereNotNull('home_team_id')->where('home_team_id', $resolvedTeamId)->exists()
            || $tournament->fixtures()->whereNotNull('away_team_id')->where('away_team_id', $resolvedTeamId)->exists())) {
            throw new DomainException('لا يمكن إزالة فريق له مباريات مجدولة');
        }

        $tournamentTeam->delete();

        $this->checkAndReopenIfSlotsAvailable($tournament);

        return response()->noContent();
    }

    private function assertEditable(Tournament $tournament): void
    {
        if ($tournament->isCompleted() || $tournament->isCancelled() || $tournament->hasSettledResult()) {
            throw new DomainException('لا يمكن تعديل الفرق بعد تسجيل أول نتيجة');
        }
    }

    private function assertCapacity(Tournament $tournament, int $additional): void
    {
        if ($tournament->teams_count <= 0) {
            return;
        }

        $registered = $tournament->registeredTeamsCount();

        if ($registered + $additional > $tournament->teams_count) {
            throw new DomainException(
                "تجاوزت سعة البطولة: المسجل {$registered} من أصل {$tournament->teams_count}",
            );
        }
    }

    /**
     * Team names must be unique within the tournament (not globally across
     * tournaments), so identical free teams can exist in different editions.
     *
     * @param  list<string>  $names
     */
    private function assertUniqueTeamNames(Tournament $tournament, array $names, ?int $ignoreTeamId = null): void
    {
        $existing = TournamentTeam::query()
            ->where('tournament_id', $tournament->id)
            ->where('status', TournamentTeam::STATUS_REGISTERED)
            ->with('team:id,name')
            ->get()
            ->filter(fn (TournamentTeam $pivot) => $ignoreTeamId === null || (int) $pivot->team_id !== $ignoreTeamId)
            ->map(fn (TournamentTeam $pivot) => $pivot->team ? mb_strtolower(trim($pivot->team->name)) : null)
            ->filter()
            ->values()
            ->all();

        $seen = [];

        foreach ($names as $name) {
            $name = trim($name);
            $normalized = mb_strtolower($name);

            if ($normalized === '' || in_array($normalized, $existing, true) || isset($seen[$normalized])) {
                throw new DomainException("يوجد فريق باسم \"{$name}\" مسجل بالفعل في هذه البطولة");
            }

            $seen[$normalized] = true;
        }
    }

    private function checkAndCloseIfFull(Tournament $tournament): void
    {
        $registeredNow = $tournament->tournamentTeams()->count();
        if ($registeredNow >= (int) $tournament->teams_count && $tournament->status === Tournament::STATUS_OPEN_FOR_REGISTRATION) {
            $tournament->update(['status' => Tournament::STATUS_REGISTRATION_CLOSED]);
        }
    }

    private function checkAndReopenIfSlotsAvailable(Tournament $tournament): void
    {
        $registeredNow = $tournament->tournamentTeams()->count();
        if ($registeredNow < (int) $tournament->teams_count
            && $tournament->status === Tournament::STATUS_REGISTRATION_CLOSED
            && $tournament->registrationWindowOpen()
            && $tournament->draw_confirmed_at === null) {
            $tournament->update(['status' => Tournament::STATUS_OPEN_FOR_REGISTRATION]);
        }
    }
}
