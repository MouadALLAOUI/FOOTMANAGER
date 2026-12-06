<?php

namespace Tests\Feature\Committee;

use App\Domains\Competition\Models\Fixture;
use App\Domains\Team\Models\Team;
use App\Domains\Tournament\Models\Tournament;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\StreamsProgress;
use Tests\TestCase;

class MatchClockTest extends TestCase
{
    use RefreshDatabase, StreamsProgress;

    public function test_pause_holds_the_clock_and_added_time_is_stored(): void
    {
        $this->section('Match clock: pause, resume, added time');
        Sanctum::actingAs(User::factory()->committee()->approved()->create());

        $this->step('building a tournament with fixtures');
        $tournament = Tournament::findOrFail($this->postJson('/api/committee/tournaments', [
            'name' => 'بطولة الساعة', 'edition' => '1', 'category' => 'أكابر', 'location' => 'تكامورت',
            'start_date' => '2026-09-01', 'end_date' => '2026-09-20', 'tournament_format' => 'groups_knockout',
            'teams_count' => 8, 'groups_count' => 2, 'teams_per_group' => 4, 'knockout_teams' => 4,
            'points_for_win' => 3, 'points_for_draw' => 1, 'points_for_loss' => 0,
        ])->assertCreated()->json('data.id'));
        $teams = Team::factory()->count(8)->create()->pluck('id')->all();
        $this->postJson("/api/committee/tournaments/{$tournament->id}/teams", ['team_ids' => $teams])->assertOk();
        $this->postJson("/api/committee/tournaments/{$tournament->id}/draw")->assertOk();
        $this->postJson("/api/committee/tournaments/{$tournament->id}/fixtures")->assertCreated();
        $fixture = Fixture::where('competition_id', $tournament->competition_id)->whereNotNull('group_id')->firstOrFail();
        $base = "/api/committee/tournaments/{$tournament->id}/fixtures/{$fixture->id}";

        $this->step('the clock cannot be paused before kick-off');
        $this->postJson("{$base}/clock", ['paused' => true])->assertStatus(422);

        $this->postJson("{$base}/start")->assertOk();
        $kickoff = $fixture->fresh()->match->kicked_off_at;

        $this->step('pausing for five minutes, then resuming');
        $this->postJson("{$base}/clock", ['paused' => true])->assertOk();
        $this->travel(5)->minutes();
        $this->postJson("{$base}/clock", ['paused' => false])->assertOk();

        $match = $fixture->fresh()->match;
        $this->assertNull($match->clock_paused_at);
        $this->assertEqualsWithDelta(300, $kickoff->diffInSeconds($match->kicked_off_at), 2);

        $this->step('setting added time twice keeps the last value');
        $this->postJson("{$base}/clock", ['added_minutes' => 3])->assertOk();
        $this->postJson("{$base}/clock", ['added_minutes' => 3])->assertOk();
        $this->assertSame(3, $fixture->fresh()->match->first_half_added_minutes);
        $this->postJson("{$base}/clock", ['added_minutes' => 31])->assertStatus(422);
    }
}
