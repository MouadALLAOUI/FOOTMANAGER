<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdReportTest extends TestCase
{
    use RefreshDatabase;

    private AdCampaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $placement = AdPlacement::where('key', 'HOME_TOP_BANNER')->firstOrFail();
        $advertiser = Advertiser::create(['name' => 'Sport Plus', 'category' => 'sports_store', 'status' => 'active']);
        $this->campaign = new AdCampaign([
            'advertiser_id' => $advertiser->id, 'placement_id' => $placement->id, 'title' => 'Offer',
            'starts_at' => now()->subDays(3), 'ends_at' => now()->addDay(),
        ]);
        $this->campaign->forceFill(['status' => AdCampaign::APPROVED])->save();
    }

    private function event(string $type, string $surface, string $day, string $sid): void
    {
        DB::table('ad_events')->insert([
            'campaign_id' => $this->campaign->id, 'placement_id' => $this->campaign->placement_id, 'type' => $type,
            'session_hash' => hash('sha256', $sid), 'surface' => $surface, 'day' => $day, 'created_at' => now(),
        ]);
    }

    public function test_report_counts_per_day_and_surface_and_handles_zero(): void
    {
        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'admin']));

        $empty = $this->getJson("/api/admin/campaigns/{$this->campaign->id}/report")->assertOk();
        $empty->assertJsonPath('data.totals.impressions', 0)->assertJsonPath('data.totals.ctr', 0);

        foreach (['a', 'b', 'c', 'd'] as $sid) {
            $this->event('impression', 'web', '2026-12-04', $sid);
        }
        $this->event('click', 'web', '2026-12-04', 'a');
        $this->event('impression', 'app', '2026-12-05', 'e');

        $report = $this->getJson("/api/admin/campaigns/{$this->campaign->id}/report")->assertOk()->json('data');

        $this->assertSame(5, $report['totals']['impressions']);
        $this->assertSame(1, $report['totals']['clicks']);
        $this->assertEquals(20, $report['totals']['ctr']);
        $this->assertSame(['2026-12-04', '2026-12-05'], array_column($report['days'], 'day'));
        $this->assertEquals(25, $report['days'][0]['ctr']);
        $this->assertEqualsCanonicalizing(['web', 'app'], array_column($report['by_surface'], 'surface'));
    }

    public function test_export_is_a_csv_and_is_audited(): void
    {
        $admin = User::factory()->approved()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $this->event('impression', 'web', '2026-12-04', 'a');
        $this->event('click', 'web', '2026-12-04', 'a');

        $response = $this->get("/api/admin/campaigns/{$this->campaign->id}/report/export")->assertOk();
        $csv = $response->streamedContent();

        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));
        $this->assertStringContainsString("day,impressions,clicks,ctr_percent", $csv);
        $this->assertStringContainsString('2026-12-04,1,1,100', $csv);
        $this->assertSame(1, AuditLog::where('action', 'campaign.report_exported')->where('subject_id', $this->campaign->id)->where('actor_id', $admin->id)->count());
    }

    public function test_reports_need_the_ads_view_permission(): void
    {
        $nobody = User::factory()->approved()->create(['role' => 'sub_admin']);
        Sanctum::actingAs($nobody);
        $this->getJson("/api/admin/campaigns/{$this->campaign->id}/report")->assertForbidden();
        $this->get("/api/admin/campaigns/{$this->campaign->id}/report/export")->assertForbidden();

        $viewer = User::factory()->approved()->create(['role' => 'sub_admin']);
        $viewer->permissions()->sync(Permission::where('slug', 'ads.view')->pluck('id'));
        Sanctum::actingAs($viewer);
        $this->getJson("/api/admin/campaigns/{$this->campaign->id}/report")->assertOk();
    }
}
