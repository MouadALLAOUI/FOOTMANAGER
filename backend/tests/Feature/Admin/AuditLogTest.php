<?php

namespace Tests\Feature\Admin;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        $this->admin = User::factory()->approved()->create(['role' => 'admin']);
    }

    public function test_admin_write_is_recorded_with_actor_and_target(): void
    {
        $manager = User::factory()->pending()->create(['role' => 'manager']);
        Sanctum::actingAs($this->admin);

        $this->putJson("/api/admin/managers/{$manager->id}/approve")->assertOk();

        $log = AuditLog::where('action', 'ManagerApprovalController::approve')->sole();
        $this->assertSame($this->admin->id, $log->actor_id);
        $this->assertSame($manager->id, $log->subject_id);
        $this->assertSame('PUT', $log->method);
    }

    public function test_reads_and_failed_writes_are_not_recorded(): void
    {
        Sanctum::actingAs($this->admin);

        $this->getJson('/api/admin/managers')->assertOk();
        $this->putJson('/api/admin/managers/999999/approve')->assertNotFound();

        $this->assertSame(0, AuditLog::count());
    }

    public function test_commercial_switches_start_off_and_each_change_keeps_before_and_after(): void
    {
        foreach (['ads_enabled', 'sponsorships_display_enabled', 'commissions_enabled', 'payments_enabled'] as $key) {
            $this->assertFalse(\App\Models\Setting::get($key), "{$key} must be OFF by default");
        }

        Sanctum::actingAs($this->admin);
        $this->putJson('/api/admin/settings', ['settings' => [
            ['key' => 'ads_enabled', 'value' => true],
            ['key' => 'payments_enabled', 'value' => false], // unchanged → no entry
        ]])->assertOk();

        $log = AuditLog::where('action', 'setting.changed')->sole();
        $this->assertSame(['key' => 'ads_enabled', 'value' => false], $log->before);
        $this->assertSame(['key' => 'ads_enabled', 'value' => true], $log->after);
        $this->assertTrue(\App\Models\Setting::get('ads_enabled'));
        $this->assertFalse(\App\Models\Setting::get('payments_enabled'));
        // The generic middleware entry is skipped for settings: one row per real change.
        $this->assertSame(1, AuditLog::count());
    }

    public function test_secrets_are_hidden_in_the_payload(): void
    {
        $this->seed(\Database\Seeders\PermissionSeeder::class);
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/admin/sub-admins', [
            'name' => 'Sub',
            'phone' => '0600000001',
            'password' => 'Secret123!',
            'permissions' => ['settings.view'],
        ])->assertSuccessful();

        $log = AuditLog::where('action', 'SubAdminController::store')->sole();
        $this->assertSame('[hidden]', $log->after['password']);
        $this->assertStringNotContainsString('Secret123', json_encode($log->after));
        $this->assertSame('Sub', $log->after['name']);
    }

    public function test_only_the_main_admin_reads_the_log(): void
    {
        AuditLog::create(['actor_id' => $this->admin->id, 'action' => 'x']);

        Sanctum::actingAs($this->admin);
        $this->getJson('/api/admin/audit-logs')->assertOk()->assertJsonPath('total', 1);

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'sub_admin']));
        $this->getJson('/api/admin/audit-logs')->assertForbidden();

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'manager']));
        $this->getJson('/api/admin/audit-logs')->assertForbidden();
    }
}
