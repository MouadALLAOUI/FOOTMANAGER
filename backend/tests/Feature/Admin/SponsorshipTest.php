<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentSponsor;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SponsorshipTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Advertiser $advertiser;

    private Tournament $tournament;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->approved()->create(['role' => 'admin']);
        $organizer = User::factory()->committee()->approved()->create();
        $this->advertiser = Advertiser::create(['name' => 'Sport Plus', 'category' => 'sports_store', 'status' => 'active']);
        $this->tournament = Tournament::create([
            'organizer_id' => $organizer->id, 'name' => 'Cup', 'slug' => 'cup-'.uniqid(),
            'status' => Tournament::STATUS_OPEN_FOR_REGISTRATION, 'tournament_format' => 'league',
            'registration_end_at' => now()->addDays(10), 'start_date' => now()->addDays(20)->toDateString(),
        ]);
    }

    private function payload(array $over = []): array
    {
        return $over + [
            'advertiser_id' => $this->advertiser->id,
            'tournament_id' => $this->tournament->id,
            'level' => 'sponsor',
            'starts_at' => now()->subDay()->toDateTimeString(),
            'ends_at' => now()->addDays(30)->toDateTimeString(),
            'agreed_amount' => 500,
        ];
    }

    private function publicNames(): array
    {
        return collect($this->getJson("/api/v1/tournaments/{$this->tournament->id}/sponsors")->assertOk()->json('data'))->pluck('name')->all();
    }

    public function test_agreement_is_created_audited_and_shown_only_when_display_is_on(): void
    {
        Sanctum::actingAs($this->admin);

        $id = $this->postJson('/api/admin/sponsorships', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.name', 'Sport Plus')
            ->assertJsonPath('data.state', 'active')
            ->json('data.id');

        $this->assertTrue(TournamentSponsor::findOrFail($id)->is_test);
        $this->assertSame(1, AuditLog::where('action', 'sponsorship.created')->where('subject_id', $id)->count());

        // Display switch is OFF by default: the public sees nothing.
        $this->assertSame([], $this->publicNames());

        Setting::where('key', 'sponsorships_display_enabled')->update(['value' => '1']);
        $this->assertSame(['Sport Plus'], $this->publicNames());
        $this->assertStringNotContainsString('agreed_amount', json_encode($this->getJson("/api/v1/tournaments/{$this->tournament->id}/sponsors")->json()));

        // Outside the period, cancelled, or archived advertiser: hidden again.
        TournamentSponsor::whereKey($id)->update(['starts_at' => now()->addDay()]);
        $this->assertSame([], $this->publicNames());
        TournamentSponsor::whereKey($id)->update(['starts_at' => now()->subDay()]);
        $this->assertSame(['Sport Plus'], $this->publicNames());
        $this->advertiser->update(['status' => 'archived']);
        $this->assertSame([], $this->publicNames());
        $this->advertiser->update(['status' => 'active']);
        $this->postJson("/api/admin/sponsorships/{$id}/cancel")->assertOk()->assertJsonPath('data.state', 'cancelled');
        $this->assertSame([], $this->publicNames());
    }

    public function test_committee_sponsors_keep_showing_and_cannot_touch_agreements(): void
    {
        $own = TournamentSponsor::create(['tournament_id' => $this->tournament->id, 'name' => 'Local Bakery']);
        $this->assertSame(['Local Bakery'], $this->publicNames());

        Sanctum::actingAs($this->admin);
        $id = $this->postJson('/api/admin/sponsorships', $this->payload())->assertCreated()->json('data.id');

        $organizer = User::find($this->tournament->organizer_id);
        Sanctum::actingAs($organizer);
        $this->putJson("/api/committee/tournaments/{$this->tournament->id}/sponsors/{$id}", ['name' => 'Hacked'])->assertForbidden();
        $this->deleteJson("/api/committee/tournaments/{$this->tournament->id}/sponsors/{$id}")->assertForbidden();
        $this->assertSame('Sport Plus', TournamentSponsor::findOrFail($id)->name);

        // The admin list shows only agreements.
        Sanctum::actingAs($this->admin);
        $this->getJson('/api/admin/sponsorships')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('counts.active', 1);
        $this->assertNotNull($own->fresh());
    }

    public function test_validation_duplicates_and_permissions(): void
    {
        Sanctum::actingAs($this->admin);
        $this->postJson('/api/admin/sponsorships', $this->payload(['level' => 'gold']))->assertStatus(422)->assertJsonValidationErrors('level');
        $this->postJson('/api/admin/sponsorships', $this->payload(['ends_at' => now()->subDays(5)->toDateTimeString()]))->assertStatus(422)->assertJsonValidationErrors('ends_at');

        $this->postJson('/api/admin/sponsorships', $this->payload())->assertCreated();
        $this->postJson('/api/admin/sponsorships', $this->payload())->assertStatus(409);

        $this->advertiser->update(['status' => 'archived']);
        $this->postJson('/api/admin/sponsorships', $this->payload(['starts_at' => now()->addYear()->toDateTimeString(), 'ends_at' => now()->addYears(2)->toDateTimeString()]))->assertStatus(422);

        $viewer = User::factory()->approved()->create(['role' => 'sub_admin']);
        $viewer->permissions()->sync(Permission::where('slug', 'ads.view')->pluck('id'));
        Sanctum::actingAs($viewer);
        $this->getJson('/api/admin/sponsorships')->assertOk();
        $this->postJson('/api/admin/sponsorships', $this->payload())->assertForbidden();
    }
}
