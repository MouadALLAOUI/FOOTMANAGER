<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentSponsor;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceTest extends TestCase
{
    use RefreshDatabase;

    private Advertiser $advertiser;

    private Tournament $tournament;

    protected function setUp(): void
    {
        parent::setUp();
        $this->advertiser = Advertiser::create(['name' => '=Evil Store', 'category' => 'other', 'status' => 'active']);
        $organizer = User::factory()->committee()->approved()->create();
        $this->tournament = Tournament::create([
            'organizer_id' => $organizer->id, 'name' => 'Cup', 'slug' => 'cup-'.uniqid(),
            'status' => Tournament::STATUS_OPEN_FOR_REGISTRATION, 'tournament_format' => 'league',
            'registration_end_at' => now()->addDays(10), 'start_date' => now()->addDays(20)->toDateString(),
        ]);
    }

    private function campaign(string $status, ?float $price, bool $test = true): void
    {
        $c = new AdCampaign([
            'advertiser_id' => $this->advertiser->id, 'placement_id' => AdPlacement::where('key', 'HOME_TOP_BANNER')->value('id'),
            'title' => 'Offer', 'starts_at' => now()->subDay(), 'ends_at' => now()->addDay(), 'agreed_price' => $price,
        ]);
        $c->forceFill(['status' => $status, 'is_test' => $test])->save();
    }

    private function sponsorship(string $status, float $amount): void
    {
        $s = new TournamentSponsor(['tournament_id' => $this->tournament->id, 'advertiser_id' => $this->advertiser->id, 'name' => 'x', 'agreed_amount' => $amount, 'starts_at' => now()->subDay(), 'ends_at' => now()->addDay(), 'level' => 'sponsor']);
        $s->forceFill(['status' => $status])->save();
    }

    public function test_summary_counts_only_committed_agreements_and_separates_test_from_real(): void
    {
        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'admin']));

        $this->campaign('approved', 100);
        $this->campaign('completed', 50.5);
        $this->campaign('approved', null);          // no price: counted, adds nothing
        $this->campaign('approved', 300, false);    // real data
        $this->campaign('draft', 999);              // not agreed yet
        $this->campaign('rejected', 999);
        $this->campaign('cancelled', 999);
        $this->sponsorship('active', 200);
        $this->sponsorship('cancelled', 999);
        // A committee sponsor (no advertiser) is not an agreement.
        TournamentSponsor::create(['tournament_id' => $this->tournament->id, 'name' => 'Bakery', 'agreed_amount' => 999]);

        $d = $this->getJson('/api/admin/finance/summary')->assertOk()->json('data');

        $this->assertEquals(350.5, $d['test']['agreed']);
        $this->assertSame(4, $d['test']['count']);
        $this->assertEquals(0, $d['test']['paid']);
        $this->assertEquals(350.5, $d['test']['due']);
        $this->assertEquals(150.5, $d['test']['by_type']['campaign']['agreed']);
        $this->assertEquals(200, $d['test']['by_type']['sponsorship']['agreed']);
        $this->assertEquals(300, $d['real']['agreed']);
        $this->assertFalse($d['paid_tracked']);
        $this->assertFalse($d['payments_enabled']);
    }

    public function test_ledger_filters_and_export_is_safe_and_audited(): void
    {
        $admin = User::factory()->approved()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $this->campaign('approved', 100);
        $this->sponsorship('active', 200);

        $this->getJson('/api/admin/finance/agreements')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/admin/finance/agreements?type=sponsorship')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.amount', '200.00');
        $this->getJson('/api/admin/finance/agreements?type=nope')->assertStatus(422);

        $csv = $this->get('/api/admin/finance/agreements/export')->assertOk()->streamedContent();
        $this->assertStringContainsString('type,advertiser,title,detail,starts_at,ends_at,agreed,paid,due,currency,test_data', $csv);
        $this->assertStringContainsString("'=Evil Store", $csv);
        $this->assertStringNotContainsString(',=Evil Store', $csv);
        $this->assertSame(1, AuditLog::where('action', 'finance.exported')->where('actor_id', $admin->id)->count());
    }

    public function test_view_and_export_are_separate_permissions(): void
    {
        $viewer = User::factory()->approved()->create(['role' => 'sub_admin']);
        $viewer->permissions()->sync(Permission::where('slug', 'finance.view')->pluck('id'));
        Sanctum::actingAs($viewer);
        $this->getJson('/api/admin/finance/summary')->assertOk();
        $this->get('/api/admin/finance/agreements/export')->assertForbidden();

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'sub_admin']));
        $this->getJson('/api/admin/finance/summary')->assertForbidden();
    }
}
