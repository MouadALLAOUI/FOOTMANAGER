<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\AdPlacement;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdPlacementTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_seven_spec_placements_exist_inactive_with_reference_prices(): void
    {
        $keys = AdPlacement::orderBy('id')->pluck('key')->all();
        $this->assertSame([
            'HOME_TOP_BANNER', 'HOME_SECTION_BANNER', 'TOURNAMENT_SPONSOR', 'TOURNAMENT_FEATURED_SPONSOR',
            'VENUE_FEATURED', 'SPORTS_PARTNER', 'MATCH_EVENT_SPONSOR',
        ], $keys);
        $this->assertSame(0, AdPlacement::where('is_active', true)->count());
        $this->assertSame('300.00', AdPlacement::where('key', 'TOURNAMENT_SPONSOR')->value('reference_price'));
        $this->assertSame('600.00', AdPlacement::where('key', 'TOURNAMENT_SPONSOR')->value('reference_price_max'));
    }

    public function test_admin_edits_price_and_activation_and_the_change_is_audited(): void
    {
        $admin = User::factory()->approved()->create(['role' => 'admin']);
        $placement = AdPlacement::where('key', 'VENUE_FEATURED')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/ad-placements')->assertOk()->assertJsonCount(7, 'data')->assertJsonPath('ads_enabled', false);

        $this->putJson("/api/admin/ad-placements/{$placement->id}", ['reference_price' => 59, 'is_active' => true, 'name' => $placement->name])
            ->assertOk()
            ->assertJsonPath('data.reference_price', '59.00')
            ->assertJsonPath('data.is_active', true);

        $log = AuditLog::where('action', 'placement.updated')->sole();
        $this->assertEquals(['reference_price' => '49.00', 'is_active' => false, 'key' => 'VENUE_FEATURED'], $log->before);
        $this->assertEquals(['reference_price' => '59.00', 'is_active' => true, 'key' => 'VENUE_FEATURED'], $log->after);
        $this->assertSame(1, AuditLog::count()); // no duplicate generic entry, unchanged name not listed
    }

    public function test_validation_and_permissions(): void
    {
        $this->seed(\Database\Seeders\PermissionSeeder::class);
        $placement = AdPlacement::where('key', 'TOURNAMENT_SPONSOR')->firstOrFail();

        $viewer = User::factory()->approved()->create(['role' => 'sub_admin']);
        $viewer->permissions()->sync(Permission::where('slug', 'ads.view')->pluck('id'));
        Sanctum::actingAs($viewer);
        $this->getJson('/api/admin/ad-placements')->assertOk();
        $this->putJson("/api/admin/ad-placements/{$placement->id}", ['reference_price' => 1])->assertForbidden();

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'admin']));
        $this->putJson("/api/admin/ad-placements/{$placement->id}", [
            'reference_price' => 700, 'reference_price_max' => 600, 'aspect_ratio' => 'wide', 'max_concurrent' => 0,
        ])->assertUnprocessable()->assertJsonValidationErrors(['reference_price_max', 'aspect_ratio', 'max_concurrent']);
    }
}
