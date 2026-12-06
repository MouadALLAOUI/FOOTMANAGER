<?php

namespace Tests\Feature\Invitation;

use App\Domains\Device\Services\PushNotificationService;
use App\Domains\Invitation\Models\TournamentInvitation;
use App\Domains\Invitation\Services\PlayerInvitationService;
use App\Domains\Invitation\Services\TournamentInvitationService;
use App\Domains\Invitation\Support\InvitationState;
use App\Domains\Match\Models\MatchRequest;
use App\Domains\Match\Models\PlayerMatchRequest;
use App\Domains\Notification\Models\AppNotification;
use App\Domains\Player\Models\PlayerProfile;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use App\Domains\Tournament\Policies\TournamentPolicy;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SmartInvitationTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private Team $team;

    private MatchRequest $match;

    protected function setUp(): void
    {
        parent::setUp();

        // No device pushes in tests; the in-app record is what is asserted.
        $this->app->instance(PushNotificationService::class, new class
        {
            public function __call($method, $args)
            {
                return null;
            }
        });

        $this->manager = User::factory()->approved()->create();
        $this->team = Team::factory()->create(['manager_id' => $this->manager->id, 'city' => 'Casablanca', 'visibility' => 'public']);
        $this->match = MatchRequest::factory()->create(['host_team_id' => $this->team->id, 'status' => 'open']);
    }

    private function player(array $profile = []): User
    {
        $user = User::factory()->approved()->create(['role' => 'player']);
        PlayerProfile::create(array_merge([
            'user_id' => $user->id,
            'city' => 'Casablanca',
            'position' => 'forward',
            'visibility' => 'public',
            'recruitment_available' => true,
            'availability_status' => 'available',
            'contact_visibility' => 'private',
        ], $profile));

        return $user;
    }

    private function service(): PlayerInvitationService
    {
        return app(PlayerInvitationService::class);
    }

    public function test_discovery_is_city_level_and_respects_consent(): void
    {
        $ok = $this->player();
        $optedOut = $this->player(['recruitment_available' => false]);
        $private = $this->player(['visibility' => 'private']);
        $otherCity = $this->player(['city' => 'Rabat']);

        $items = $this->service()->discover($this->manager, $this->match, [])->items();
        $ids = collect($items)->pluck('id')->all();

        $this->assertContains($ok->id, $ids);
        $this->assertNotContains($optedOut->id, $ids);
        $this->assertNotContains($private->id, $ids);
        $this->assertNotContains($otherCity->id, $ids);
        $this->assertStringNotContainsString('phone', json_encode($items));
    }

    public function test_another_manager_cannot_use_the_match(): void
    {
        $stranger = User::factory()->approved()->create();

        $this->expectException(DomainException::class);
        $this->service()->matchFor($stranger, $this->match->id);
    }

    public function test_send_skips_duplicates_and_opted_out_players(): void
    {
        $ok = $this->player();
        $optedOut = $this->player(['recruitment_available' => false]);

        $first = $this->service()->send($this->manager, $this->match, [$ok->id, $optedOut->id], "سطر\nثان", null);
        $second = $this->service()->send($this->manager, $this->match, [$ok->id], null, null);

        $this->assertCount(1, $first['sent']);
        $this->assertArrayHasKey($optedOut->id, $first['skipped']);
        $this->assertSame([], $second['sent']);

        $invitation = PlayerMatchRequest::findOrFail($first['sent'][0]);
        $this->assertSame("سطر\nثان", $invitation->message);
        $this->assertSame($this->manager->id, $invitation->invited_by);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $ok->id, 'type' => 'player_invite_received']);
    }

    public function test_favorites_are_personal_and_silent(): void
    {
        $player = $this->player();
        $otherManager = User::factory()->approved()->create();

        $this->service()->toggleFavorite($this->manager, $player->id, true);

        $this->assertSame([$player->id], $this->service()->favoritePlayerIds($this->manager));
        $this->assertSame([], $this->service()->favoritePlayerIds($otherManager));
        $this->assertDatabaseMissing('app_notifications', ['user_id' => $player->id]);
    }

    public function test_lifecycle_viewed_cancelled_reopened_expired(): void
    {
        $player = $this->player();
        $id = $this->service()->send($this->manager, $this->match, [$player->id], null, null)['sent'][0];
        $invitation = PlayerMatchRequest::findOrFail($id);

        $this->assertSame(InvitationState::SENT, InvitationState::of($invitation));

        Sanctum::actingAs($player);
        $this->getJson("/api/player/invitations/{$id}")->assertOk()->assertJsonPath('data.state', 'viewed');

        $this->service()->cancel($this->manager, $invitation->fresh());
        $this->assertSame(InvitationState::CANCELLED, InvitationState::of($invitation->fresh()));

        $this->assertCount(1, $this->service()->send($this->manager, $this->match, [$player->id], null, null)['sent']);

        $invitation->fresh()->forceFill(['expires_at' => now()->subMinute()])->save();
        $this->assertSame(InvitationState::EXPIRED, InvitationState::of($invitation->fresh()));
    }

    public function test_reminders_respect_the_cooldown(): void
    {
        $player = $this->player();
        $id = $this->service()->send($this->manager, $this->match, [$player->id], null, null)['sent'][0];

        try {
            $this->service()->remind($this->manager, PlayerMatchRequest::findOrFail($id));
            $this->fail('A reminder right after sending must be refused.');
        } catch (DomainException $e) {
            $this->assertSame(429, $e->getCode());
        }

        $this->travel(25)->hours();
        $this->service()->remind($this->manager, PlayerMatchRequest::findOrFail($id));
        $this->assertSame(1, PlayerMatchRequest::findOrFail($id)->reminder_count);
    }

    public function test_daily_quota_blocks_mass_sending(): void
    {
        config(['invitations.max_per_day' => 1]);
        $a = $this->player();
        $b = $this->player();

        $this->service()->send($this->manager, $this->match, [$a->id], null, null);

        $this->expectException(DomainException::class);
        $this->service()->send($this->manager, $this->match, [$b->id], null, null);
    }

    private function tournament(User $organizer, array $attributes = []): Tournament
    {
        return Tournament::create(array_merge([
            'organizer_id' => $organizer->id,
            'name' => 'Cup '.uniqid(),
            'slug' => 'cup-'.uniqid(),
            'status' => Tournament::STATUS_OPEN_FOR_REGISTRATION,
            'tournament_format' => 'league',
            'registration_end_at' => now()->addDays(10),
            'start_date' => now()->addDays(20)->toDateString(),
        ], $attributes));
    }

    public function test_accepting_a_tournament_invitation_does_not_register_the_team(): void
    {
        $committee = User::factory()->committee()->approved()->create();
        $tournament = $this->tournament($committee);
        $service = app(TournamentInvitationService::class);

        $sent = $service->send($committee, $tournament, [$this->team->id], 'يسر اللجنة دعوتكم', null);
        $this->assertCount(1, $sent['sent']);

        $accepted = $service->respond($this->manager, $sent['sent'][0], true);

        $this->assertSame(TournamentInvitation::STATUS_ACCEPTED, $accepted->status);
        $this->assertSame(0, TournamentTeam::where('tournament_id', $tournament->id)->count());
        $this->assertSame('register', $service->present($accepted->load('tournament', 'team'), false)['registration']['next_action']);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $committee->id, 'type' => 'tournament_invitation_accepted']);

        $this->expectException(DomainException::class);
        $service->respond($this->manager, $sent['sent'][0], false);
    }

    public function test_only_the_organizer_manages_and_opted_out_managers_are_hidden(): void
    {
        $organizer = User::factory()->committee()->approved()->create();
        $other = User::factory()->committee()->approved()->create();
        $tournament = $this->tournament($organizer);
        $service = app(TournamentInvitationService::class);

        $this->assertTrue((new TournamentPolicy)->manage($organizer, $tournament));
        $this->assertFalse((new TournamentPolicy)->manage($other, $tournament));

        $this->assertContains($this->team->id, collect($service->discover($organizer, $tournament, ['city' => 'Casablanca'])->items())->pluck('id')->all());

        $this->manager->forceFill(['accepts_tournament_invitations' => false])->save();
        $this->assertNotContains($this->team->id, collect($service->discover($organizer, $tournament, ['city' => 'Casablanca'])->items())->pluck('id')->all());
        $this->assertSame([], $service->send($organizer, $tournament, [$this->team->id], null, null)['sent']);
    }

    public function test_closed_tournaments_cannot_send_invitations(): void
    {
        $committee = User::factory()->committee()->approved()->create();
        $tournament = $this->tournament($committee, ['status' => Tournament::STATUS_IN_PROGRESS]);

        $this->expectException(DomainException::class);
        app(TournamentInvitationService::class)->send($committee, $tournament, [$this->team->id], null, null);
    }

    public function test_manager_can_ask_to_join_only_while_places_are_left(): void
    {
        $organizer = User::factory()->approved()->create(['role' => 'committee']);
        $otherTeam = Team::factory()->create();

        $open = $this->tournament($organizer, ['teams_count' => 2]);
        TournamentTeam::create(['tournament_id' => $open->id, 'team_id' => $otherTeam->id, 'status' => TournamentTeam::STATUS_REGISTERED]);

        $full = $this->tournament($organizer, ['teams_count' => 1]);
        TournamentTeam::create(['tournament_id' => $full->id, 'team_id' => $otherTeam->id, 'status' => TournamentTeam::STATUS_REGISTERED]);

        Sanctum::actingAs($this->manager);

        $this->getJson("/api/manager/tournaments/{$open->id}")
            ->assertOk()
            ->assertJsonPath('data.can_register', true)
            ->assertJsonPath('data.remaining_teams', 1);

        $this->postJson("/api/manager/tournaments/{$open->id}/register")
            ->assertOk()
            ->assertJsonPath('data.my_registration', TournamentTeam::STATUS_PENDING)
            ->assertJsonPath('data.can_register', false);

        $this->assertSame(1, AppNotification::where('user_id', $organizer->id)->where('type', 'tournament_team_request')->count());

        $this->getJson("/api/manager/tournaments/{$full->id}")
            ->assertOk()
            ->assertJsonPath('data.can_register', false)
            ->assertJsonPath('data.remaining_teams', 0);

        $this->postJson("/api/manager/tournaments/{$full->id}/register")->assertStatus(422);
    }
}
