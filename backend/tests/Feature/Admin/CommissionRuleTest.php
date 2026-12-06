<?php

namespace Tests\Feature\Admin;

use App\Domains\Finance\Models\CommissionRule;
use App\Domains\Finance\Services\CommissionCalculator;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommissionRuleTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->approved()->create(['role' => 'admin']);
    }

    private function rule(array $over = []): array
    {
        return $over + ['name' => '10% bookings', 'applies_to' => 'booking', 'kind' => 'percent', 'value' => 10];
    }

    public function test_calculator_covers_percent_fixed_cap_minimum_city_exempt_and_start_date(): void
    {
        $calc = new CommissionCalculator;
        $make = fn (array $a) => (new CommissionRule($a + ['kind' => 'percent', 'value' => 10]))->setAttribute('cap', $a['cap'] ?? null);
        $on = now();

        $r = $calc->calculate($make([]), 200, 'Casablanca', null, $on);
        $this->assertSame([true, 20.0, 180.0], [$r['eligible'], $r['commission'], $r['net']]);

        $r = $calc->calculate($make(['kind' => 'fixed', 'value' => 15]), 200, null, null, $on);
        $this->assertSame(15.0, $r['commission']);

        $r = $calc->calculate($make(['kind' => 'fixed', 'value' => 500]), 200, null, null, $on);
        $this->assertSame(200.0, $r['commission']); // never more than the amount

        $r = $calc->calculate($make(['cap' => 12]), 200, null, null, $on);
        $this->assertSame([12.0, true], [$r['commission'], $r['cap_applied']]);

        $this->assertSame('below_minimum', $calc->calculate($make(['min_amount' => 300]), 200, null, null, $on)['reason']);
        $this->assertSame('city_not_covered', $calc->calculate($make(['cities' => ['Rabat']]), 200, 'Casablanca', null, $on)['reason']);
        $this->assertTrue($calc->calculate($make(['cities' => ['Rabat']]), 200, 'Rabat', null, $on)['eligible']);
        $this->assertSame('exempt', $calc->calculate($make(['exempt_user_ids' => [7]]), 200, null, 7, $on)['reason']);
        $this->assertSame('not_effective_yet', $calc->calculate($make(['effective_from' => now()->addDay()->toDateString()]), 200, null, null, $on)['reason']);
        $this->assertSame(0.0, $calc->calculate($make([]), 0, null, null, $on)['commission']);
    }

    public function test_rules_start_inactive_only_one_is_active_per_area_and_changes_are_audited(): void
    {
        Sanctum::actingAs($this->admin);

        $a = $this->postJson('/api/admin/commission-rules', $this->rule())->assertCreated()->assertJsonPath('data.is_active', false)->json('data.id');
        $b = $this->postJson('/api/admin/commission-rules', $this->rule(['name' => 'Other', 'value' => 5]))->assertCreated()->json('data.id');

        $this->postJson("/api/admin/commission-rules/{$a}/activate")->assertOk()->assertJsonPath('data.is_active', true);
        $this->postJson("/api/admin/commission-rules/{$b}/activate")->assertStatus(409);
        $this->postJson("/api/admin/commission-rules/{$a}/deactivate")->assertOk();
        $this->postJson("/api/admin/commission-rules/{$b}/activate")->assertOk();

        $this->putJson("/api/admin/commission-rules/{$b}", ['value' => 8])->assertOk();
        $log = AuditLog::where('action', 'commission_rule.updated')->where('subject_id', $b)->firstOrFail();
        $this->assertEquals(['value' => ['from' => '5.00', 'to' => 8]], collect($log->after['changed'])->only('value')->all());
        $this->assertSame(['created' => 2, 'activated' => 2, 'deactivated' => 1], [
            'created' => AuditLog::where('action', 'commission_rule.created')->count(),
            'activated' => AuditLog::where('action', 'commission_rule.activated')->count(),
            'deactivated' => AuditLog::where('action', 'commission_rule.deactivated')->count(),
        ]);
    }

    public function test_validation(): void
    {
        Sanctum::actingAs($this->admin);
        $this->postJson('/api/admin/commission-rules', $this->rule(['value' => 150]))->assertStatus(422)->assertJsonValidationErrors('value');
        $this->postJson('/api/admin/commission-rules', $this->rule(['kind' => 'fixed', 'value' => 150]))->assertCreated();
        $this->postJson('/api/admin/commission-rules', $this->rule(['value' => 0]))->assertStatus(422);
        $this->postJson('/api/admin/commission-rules', $this->rule(['applies_to' => 'tips']))->assertStatus(422);
        $this->postJson('/api/admin/commission-rules', $this->rule(['exempt_user_ids' => [999999]]))->assertStatus(422);
    }

    public function test_simulation_reads_only_and_a_named_rule_can_be_tried_before_activation(): void
    {
        Sanctum::actingAs($this->admin);
        $id = $this->postJson('/api/admin/commission-rules', $this->rule(['cap' => 15]))->json('data.id');

        $this->getJson('/api/admin/commission-rules/simulate?applies_to=booking&amount=200')
            ->assertOk()->assertJsonPath('data.reason', 'no_active_rule')->assertJsonPath('data.simulation', true);

        $this->getJson("/api/admin/commission-rules/simulate?rule_id={$id}&amount=200")
            ->assertOk()
            ->assertJsonPath('data.commission', 15)
            ->assertJsonPath('data.cap_applied', true)
            ->assertJsonPath('data.net', 185)
            ->assertJsonPath('data.commissions_enabled', false);

        // The simulation is a GET: it is not logged as a change and writes no money table.
        $this->assertSame(0, AuditLog::where('action', 'like', '%simulat%')->count());
        foreach (['payments', 'terrain_bookings'] as $table) {
            $this->assertSame(0, DB::table($table)->count());
        }
    }

    public function test_projection_uses_real_bookings_without_changing_them(): void
    {
        Sanctum::actingAs($this->admin);
        $id = $this->postJson('/api/admin/commission-rules', $this->rule(['min_amount' => 100]))->json('data.id');

        $this->getJson("/api/admin/commission-rules/{$id}/projection?days=30")
            ->assertOk()
            ->assertJsonPath('data.bookings', 0)
            ->assertJsonPath('data.commission', 0);

        $other = $this->postJson('/api/admin/commission-rules', $this->rule(['name' => 'Sponsor', 'applies_to' => 'sponsorship']))->json('data.id');
        $this->getJson("/api/admin/commission-rules/{$other}/projection")->assertStatus(422);
        $this->getJson("/api/admin/commission-rules/{$id}/projection?days=0")->assertStatus(422);
    }

    public function test_permissions_view_and_manage_are_separate(): void
    {
        $viewer = User::factory()->approved()->create(['role' => 'sub_admin']);
        $viewer->permissions()->sync(Permission::where('slug', 'commissions.view')->pluck('id'));
        Sanctum::actingAs($viewer);

        $this->getJson('/api/admin/commission-rules')->assertOk();
        $this->getJson('/api/admin/commission-rules/simulate?applies_to=booking&amount=10')->assertOk();
        $this->postJson('/api/admin/commission-rules', $this->rule())->assertForbidden();

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'sub_admin']));
        $this->getJson('/api/admin/commission-rules')->assertForbidden();
    }
}
