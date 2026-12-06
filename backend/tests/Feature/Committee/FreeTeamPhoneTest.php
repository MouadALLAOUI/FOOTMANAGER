<?php

namespace Tests\Feature\Committee;

use App\Domains\Subscription\Enums\SubscriptionStatus;
use App\Domains\Subscription\Models\Plan;
use App\Domains\Subscription\Models\Subscription;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentTeam;
use App\Domains\Tournament\Resources\TournamentTeamResource;
use App\Models\User;
use Database\Seeders\FeatureSeeder;
use Database\Seeders\PlanFeatureSeeder;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FreeTeamPhoneTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_phone_is_saved_for_the_committee_and_hidden_from_the_public(): void
    {
        $this->seed([PlanSeeder::class, FeatureSeeder::class, PlanFeatureSeeder::class]);
        $committee = User::factory()->committee()->approved()->create();
        $plan = Plan::where('slug', 'platinum')->firstOrFail();
        Subscription::create([
            'user_id' => $committee->id,
            'plan_id' => $plan->id,
            'status' => SubscriptionStatus::Active,
            'starts_at' => now(),
            'ends_at' => now()->addMonth(),
            'price_at_start' => $plan->price,
            'currency' => $plan->currency,
            'billing_interval' => $plan->billing_interval,
        ]);
        Sanctum::actingAs($committee);

        $id = $this->postJson('/api/committee/tournaments', [
            'name' => 'Phone '.uniqid(),
            'tournament_format' => 'groups_knockout',
            'teams_count' => 4,
            'teams_per_group' => 2,
            'qualify_per_group' => 1,
            'knockout_teams' => 2,
            'start_date' => now()->addWeek()->toDateString(),
        ])->assertSuccessful()->json('data.id');

        $this->postJson("/api/committee/tournaments/{$id}/teams/free", ['name' => 'By phone', 'manager_phone' => '0600 00 00 01'])
            ->assertOk()
            ->assertJsonPath('data.0.contact_phone', '0600 00 00 01');

        $team = TournamentTeam::where('tournament_id', $id)->firstOrFail();

        $this->putJson("/api/committee/tournaments/{$id}/teams/{$team->team_id}", ['manager_phone' => '0600000002'])
            ->assertOk()
            ->assertJsonPath('data.0.contact_phone', '0600000002');

        $this->putJson("/api/committee/tournaments/{$id}/teams/{$team->team_id}", ['manager_phone' => 'abc'])
            ->assertStatus(422);

        // the same resource serves the public list, which must not carry the number
        $public = (new TournamentTeamResource($team->fresh()->load('team', 'group')))->response()->getData(true);
        $this->assertStringNotContainsString('0600000002', json_encode($public));
        $this->assertStringNotContainsString('0600000002', Tournament::findOrFail($id)->tournamentTeams()->get()->toJson());
    }
}
