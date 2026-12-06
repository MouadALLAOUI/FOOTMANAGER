<?php

namespace Tests\Feature\Public;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private AdPlacement $placement;

    private AdCampaign $campaign;

    private string $sid = 'visit_0123456789abcdef';

    protected function setUp(): void
    {
        parent::setUp();
        $this->placement = AdPlacement::where('key', 'HOME_TOP_BANNER')->firstOrFail();
        $this->placement->update(['is_active' => true]);
        Setting::where('key', 'ads_enabled')->update(['value' => '1']);

        $advertiser = Advertiser::create(['name' => 'Sport Plus', 'category' => 'sports_store', 'status' => 'active']);
        $this->campaign = new AdCampaign([
            'advertiser_id' => $advertiser->id,
            'placement_id' => $this->placement->id,
            'title' => 'Offer',
            'target_url' => 'https://sportplus.test',
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDay(),
            'city' => 'Casablanca',
            'agreed_price' => 99,
        ]);
        $this->campaign->forceFill(['status' => AdCampaign::APPROVED, 'creative_path' => 'campaigns/x.png'])->save();
    }

    private function ad(array $query = [])
    {
        return $this->getJson('/api/v1/ads?'.http_build_query($query + ['placement' => 'HOME_TOP_BANNER', 'surface' => 'web', 'sid' => $this->sid, 'city' => 'Casablanca']));
    }

    public function test_a_running_campaign_is_served_without_private_fields(): void
    {
        $this->ad()->assertOk()
            ->assertJsonPath('data.id', $this->campaign->id)
            ->assertJsonPath('data.target_url', 'https://sportplus.test')
            ->assertJsonMissingPath('data.agreed_price')
            ->assertJsonMissingPath('data.notes');
    }

    public function test_nothing_is_served_when_switched_off_out_of_area_or_not_running(): void
    {
        $this->ad(['city' => 'Rabat'])->assertJsonPath('data', null);
        $this->ad(['placement' => 'NOPE'])->assertJsonPath('data', null);

        $this->placement->update(['surface' => 'app']);
        $this->ad()->assertJsonPath('data', null);
        $this->placement->update(['surface' => 'both', 'is_active' => false]);
        $this->ad()->assertJsonPath('data', null);
        $this->placement->update(['is_active' => true]);

        $this->campaign->forceFill(['status' => AdCampaign::PAUSED])->save();
        $this->ad()->assertJsonPath('data', null);
        $this->campaign->forceFill(['status' => AdCampaign::APPROVED, 'starts_at' => now()->addHour()])->save();
        $this->ad()->assertJsonPath('data', null);
        $this->campaign->forceFill(['starts_at' => now()->subDay()])->save();

        Setting::where('key', 'ads_enabled')->update(['value' => '0']);
        $this->ad()->assertJsonPath('data', null);
        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", ['sid' => $this->sid, 'surface' => 'web'])->assertNotFound();
        $this->assertSame(0, DB::table('ad_events')->count());
    }

    public function test_views_and_clicks_count_once_per_session_and_day(): void
    {
        $body = ['sid' => $this->sid, 'surface' => 'web'];
        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", $body)->assertNoContent();
        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", $body)->assertNoContent();
        $this->postJson("/api/v1/ads/{$this->campaign->id}/click", $body)->assertNoContent();
        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", ['sid' => 'other_visit_abcdef0123', 'surface' => 'app'])->assertNoContent();

        $this->assertSame(2, DB::table('ad_events')->where('type', 'impression')->count());
        $this->assertSame(1, DB::table('ad_events')->where('type', 'click')->count());
        $this->assertNotSame($this->sid, DB::table('ad_events')->value('session_hash'));

        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", ['sid' => 'bad id!', 'surface' => 'web'])->assertStatus(422);
    }

    public function test_daily_view_limit_hides_the_ad_for_that_session(): void
    {
        $this->campaign->update(['frequency_cap' => 1]);

        $this->ad()->assertJsonPath('data.id', $this->campaign->id);
        $this->postJson("/api/v1/ads/{$this->campaign->id}/impression", ['sid' => $this->sid, 'surface' => 'web']);

        $this->ad()->assertJsonPath('data', null);
        $this->ad(['sid' => 'another_visit_00000001'])->assertJsonPath('data.id', $this->campaign->id);
    }
}
