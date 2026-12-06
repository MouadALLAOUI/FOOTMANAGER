<?php

namespace Tests\Feature\Admin;

use App\Domains\Advertising\Models\Advertiser;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdvertiserTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->admin = User::factory()->approved()->create(['role' => 'admin']);
    }

    private function subAdmin(array $slugs): User
    {
        $user = User::factory()->approved()->create(['role' => 'sub_admin']);
        $user->permissions()->sync(Permission::whereIn('slug', $slugs)->pluck('id'));

        return $user;
    }

    public function test_admin_creates_an_advertiser_with_logo_and_it_is_audited(): void
    {
        Sanctum::actingAs($this->admin);

        $id = $this->post('/api/admin/advertisers', [
            'name' => 'Sport Plus',
            'contact_name' => 'Karim',
            'phone' => '+212 600 000 000',
            'email' => 'k@sportplus.test',
            'category' => 'sports_store',
            'city' => 'Casablanca',
            'links' => ['website' => 'https://sportplus.test'],
            'notes' => 'premier contact',
            'logo' => UploadedFile::fake()->image('logo.png', 200, 200),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'active')
            ->json('data.id');

        $advertiser = Advertiser::findOrFail($id);
        $this->assertNotNull($advertiser->logo_path);
        Storage::disk('public')->assertExists($advertiser->logo_path);
        $this->assertSame($this->admin->id, $advertiser->created_by);

        // One specific entry, no duplicate from the middleware.
        $this->assertSame(1, AuditLog::where('subject_type', 'advertiser')->where('subject_id', $id)->count());
        $this->assertSame(1, AuditLog::count());
    }

    public function test_validation_rejects_unsafe_links_and_unknown_category(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/admin/advertisers', [
            'name' => 'Bad',
            'category' => 'casino',
            'links' => ['website' => 'javascript:alert(1)'],
        ])->assertUnprocessable()->assertJsonValidationErrors(['category', 'links.website']);

        $this->assertSame(0, Advertiser::count());
    }

    public function test_list_filters_and_archive_keeps_the_record(): void
    {
        $a = Advertiser::create(['name' => 'Alpha Sport', 'category' => 'sports_store', 'city' => 'Rabat', 'status' => 'active']);
        Advertiser::create(['name' => 'Beta Food', 'category' => 'food', 'city' => 'Casablanca', 'status' => 'active']);
        Sanctum::actingAs($this->admin);

        $this->getJson('/api/admin/advertisers?search=Alpha')->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/admin/advertisers?category=food')->assertOk()->assertJsonPath('data.0.name', 'Beta Food');
        $this->getJson('/api/admin/advertisers?city=Rabat')->assertOk()->assertJsonPath('total', 1);

        $this->postJson("/api/admin/advertisers/{$a->id}/archive")->assertOk()->assertJsonPath('data.status', 'archived');
        $this->getJson('/api/admin/advertisers')->assertOk()->assertJsonPath('total', 1)->assertJsonPath('counts.archived', 1);
        $this->assertDatabaseHas('advertisers', ['id' => $a->id, 'status' => 'archived']);

        // Archived → no edits until restored; the archive itself is in the history.
        $this->putJson("/api/admin/advertisers/{$a->id}", ['name' => 'X'])->assertUnprocessable();
        $this->postJson("/api/admin/advertisers/{$a->id}/restore")->assertOk();
        $this->putJson("/api/admin/advertisers/{$a->id}", ['name' => 'Alpha Sport 2'])->assertOk()->assertJsonPath('data.name', 'Alpha Sport 2');

        $history = $this->getJson("/api/admin/advertisers/{$a->id}")->assertOk()->json('history');
        $this->assertSame(
            ['AdvertiserController::update', 'AdvertiserController::restore', 'AdvertiserController::archive'],
            array_column($history, 'action'),
        );
    }

    public function test_permissions_view_and_manage_are_separate(): void
    {
        $this->seed(\Database\Seeders\PermissionSeeder::class);
        $a = Advertiser::create(['name' => 'Gamma', 'category' => 'other', 'status' => 'active']);

        Sanctum::actingAs($this->subAdmin(['users.view']));
        $this->getJson('/api/admin/advertisers')->assertForbidden();

        Sanctum::actingAs($this->subAdmin(['ads.view']));
        $this->getJson('/api/admin/advertisers')->assertOk();
        $this->postJson("/api/admin/advertisers/{$a->id}/archive")->assertForbidden();

        Sanctum::actingAs($this->subAdmin(['ads.view', 'ads.manage']));
        $this->postJson("/api/admin/advertisers/{$a->id}/archive")->assertOk();

        Sanctum::actingAs(User::factory()->approved()->create(['role' => 'manager']));
        $this->getJson('/api/admin/advertisers')->assertForbidden();
    }
}
