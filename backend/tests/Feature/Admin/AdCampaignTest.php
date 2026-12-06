<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdCampaignTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Advertiser $advertiser;

    private AdPlacement $placement;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->admin = User::factory()->approved()->create(['role' => 'admin']);
        $this->advertiser = Advertiser::create(['name' => 'Sport Plus', 'category' => 'sports_store', 'status' => 'active']);
        $this->placement = AdPlacement::where('key', 'HOME_TOP_BANNER')->firstOrFail(); // max_concurrent 1
    }

    private function subAdmin(array $slugs): User
    {
        $user = User::factory()->approved()->create(['role' => 'sub_admin']);
        $user->permissions()->sync(Permission::whereIn('slug', $slugs)->pluck('id'));

        return $user;
    }

    /** A campaign already waiting for review, without going through the API. */
    private function pending(array $attributes = []): AdCampaign
    {
        $campaign = new AdCampaign(array_merge([
            'advertiser_id' => $this->advertiser->id,
            'placement_id' => $this->placement->id,
            'title' => 'Campaign '.uniqid(),
            'starts_at' => now()->addDay(),
            'ends_at' => now()->addDays(8),
        ], $attributes));
        $campaign->forceFill(['status' => AdCampaign::PENDING, 'creative_path' => 'campaigns/x.png'])->save();

        return $campaign;
    }

    public function test_full_lifecycle_from_draft_to_completed_is_audited(): void
    {
        Sanctum::actingAs($this->admin);

        $id = $this->post('/api/admin/campaigns', [
            'advertiser_id' => $this->advertiser->id,
            'placement_id' => $this->placement->id,
            'title' => 'Ramadan offer',
            'target_url' => 'https://sportplus.test/offer',
            'starts_at' => now()->subHour()->toDateTimeString(),
            'ends_at' => now()->addWeek()->toDateTimeString(),
            'creative' => UploadedFile::fake()->image('ad.png', 1200, 300),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.state', 'draft')
            ->json('data.id');

        $this->assertTrue(AdCampaign::findOrFail($id)->is_test);

        $this->postJson("/api/admin/campaigns/{$id}/submit")->assertOk()->assertJsonPath('data.state', 'pending_review');
        $this->postJson("/api/admin/campaigns/{$id}/approve")->assertOk()->assertJsonPath('data.state', 'active');
        $this->postJson("/api/admin/campaigns/{$id}/pause")->assertOk()->assertJsonPath('data.state', 'paused');
        $this->postJson("/api/admin/campaigns/{$id}/resume")->assertOk()->assertJsonPath('data.state', 'active');
        $this->postJson("/api/admin/campaigns/{$id}/end")->assertOk()->assertJsonPath('data.state', 'completed');

        $actions = AuditLog::where('subject_type', 'campaign')->where('subject_id', $id)->orderBy('id')->pluck('action')->all();
        $this->assertSame(['campaign.created', 'campaign.submitted', 'campaign.approved', 'campaign.paused', 'campaign.resumed', 'campaign.ended'], $actions);

        $this->getJson('/api/admin/campaigns?state=completed')->assertOk()->assertJsonPath('counts.completed', 1)->assertJsonCount(1, 'data');
        $this->getJson("/api/admin/advertisers/{$this->advertiser->id}")->assertOk()->assertJsonCount(1, 'campaigns');
    }

    public function test_a_full_slot_refuses_overlapping_approvals_by_city(): void
    {
        Sanctum::actingAs($this->admin);

        $casa = $this->pending(['city' => 'Casablanca']);
        $this->postJson("/api/admin/campaigns/{$casa->id}/approve")->assertOk();

        // Same slot, same dates, same city: refused with the conflict listed.
        $clash = $this->pending(['city' => 'Casablanca']);
        $this->postJson("/api/admin/campaigns/{$clash->id}/approve")
            ->assertStatus(409)
            ->assertJsonPath('conflicts.0.id', $casa->id);

        // No city = every city, so it clashes too.
        $everywhere = $this->pending(['city' => null]);
        $this->postJson("/api/admin/campaigns/{$everywhere->id}/approve")->assertStatus(409);

        // Another city or a later period fits.
        $rabat = $this->pending(['city' => 'Rabat']);
        $this->postJson("/api/admin/campaigns/{$rabat->id}/approve")->assertOk();
        $later = $this->pending(['city' => 'Casablanca', 'starts_at' => now()->addDays(10), 'ends_at' => now()->addDays(12)]);
        $this->postJson("/api/admin/campaigns/{$later->id}/approve")->assertOk()->assertJsonPath('data.state', 'scheduled');

        // A paused campaign frees its place; resuming checks again.
        $this->postJson("/api/admin/campaigns/{$casa->id}/pause")->assertOk();
        $this->postJson("/api/admin/campaigns/{$clash->id}/approve")->assertOk();
        $this->postJson("/api/admin/campaigns/{$casa->id}/resume")->assertStatus(409);
    }

    public function test_review_needs_its_own_permission(): void
    {
        $campaign = $this->pending();

        Sanctum::actingAs($this->subAdmin(['ads.view', 'ads.manage']));
        $this->postJson("/api/admin/campaigns/{$campaign->id}/approve")->assertForbidden();
        $this->postJson("/api/admin/campaigns/{$campaign->id}/reject", ['reason' => 'x'])->assertForbidden();

        Sanctum::actingAs($this->subAdmin(['ads.view', 'ads.review']));
        $this->postJson("/api/admin/campaigns/{$campaign->id}/reject")->assertStatus(422)->assertJsonValidationErrors('reason');
        $this->postJson("/api/admin/campaigns/{$campaign->id}/reject", ['reason' => 'الصورة غير واضحة'])
            ->assertOk()
            ->assertJsonPath('data.state', 'rejected')
            ->assertJsonPath('data.rejection_reason', 'الصورة غير واضحة');
    }

    public function test_guards_on_editing_submitting_and_links(): void
    {
        Sanctum::actingAs($this->admin);

        $base = [
            'advertiser_id' => $this->advertiser->id,
            'placement_id' => $this->placement->id,
            'title' => 'No image',
            'starts_at' => now()->addDay()->toDateTimeString(),
            'ends_at' => now()->addDays(3)->toDateTimeString(),
        ];

        foreach (['http://localhost/x', 'http://127.0.0.1/x', 'javascript:alert(1)'] as $bad) {
            $this->postJson('/api/admin/campaigns', $base + ['target_url' => $bad])->assertStatus(422)->assertJsonValidationErrors('target_url');
        }
        $this->postJson('/api/admin/campaigns', array_merge($base, ['ends_at' => now()->toDateTimeString()]))->assertJsonValidationErrors('ends_at');

        // No creative: cannot be submitted.
        $id = $this->postJson('/api/admin/campaigns', $base)->assertCreated()->json('data.id');
        $this->postJson("/api/admin/campaigns/{$id}/submit")->assertStatus(422);

        // An approved campaign is not editable; a rejected one goes back to draft when edited.
        $approved = $this->pending();
        $this->postJson("/api/admin/campaigns/{$approved->id}/approve")->assertOk();
        $this->putJson("/api/admin/campaigns/{$approved->id}", ['title' => 'x'])->assertStatus(422);

        $rejected = $this->pending(['starts_at' => now()->addMonth(), 'ends_at' => now()->addMonths(2)]);
        $this->postJson("/api/admin/campaigns/{$rejected->id}/reject", ['reason' => 'سبب'])->assertOk();
        $this->putJson("/api/admin/campaigns/{$rejected->id}", ['title' => 'Fixed'])
            ->assertOk()
            ->assertJsonPath('data.state', 'draft')
            ->assertJsonPath('data.rejection_reason', null);

        // An archived advertiser blocks new campaigns.
        $this->advertiser->update(['status' => 'archived']);
        $this->postJson('/api/admin/campaigns', $base)->assertStatus(422);
    }
}
