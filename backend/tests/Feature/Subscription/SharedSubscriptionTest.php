<?php

namespace Tests\Feature\Subscription;

use App\Domains\Subscription\Enums\SubscriptionStatus;
use App\Domains\Subscription\Models\Plan;
use App\Domains\Subscription\Models\Subscription;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\FeatureSeeder;
use Database\Seeders\PlanFeatureSeeder;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Step 11: one subscription shared by the app and the website, driven only by signed sandbox notifications. */
class SharedSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Plan $plan;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([PlanSeeder::class, FeatureSeeder::class, PlanFeatureSeeder::class]);
        config(['services.payments.sandbox_secret' => 'test-secret']);
        $this->switch('payments_enabled', '1');
        $this->user = User::factory()->approved()->create(['role' => 'manager']);
        $this->plan = Plan::where('slug', 'gold')->firstOrFail();
        Sanctum::actingAs($this->user);
    }

    private function switch(string $key, string $value): void
    {
        Setting::where('key', $key)->update(['value' => $value]);
        cache()->flush();
    }

    private function checkout(): array
    {
        $res = $this->postJson('/api/subscriptions/checkout', ['plan_id' => $this->plan->id])->assertCreated();

        return [$res->json('subscription.id'), $res->json('payment_reference')];
    }

    private function notify(string $type, string $reference, string $eventId, ?string $signature = null)
    {
        $body = json_encode(['event_id' => $eventId, 'type' => $type, 'reference' => $reference]);
        $signature ??= hash_hmac('sha256', $body, 'test-secret');

        return $this->call('POST', '/api/webhooks/payments/sandbox', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_X_SIGNATURE' => $signature,
        ], $body);
    }

    /** Each real request loads the user afresh, so the test does too. */
    private function me()
    {
        Sanctum::actingAs(User::find($this->user->id));

        return $this->getJson('/api/me/subscription');
    }

    private function planStatus(): ?string
    {
        return $this->me()->json('latest_subscription.status');
    }

    public function test_buying_through_the_app_endpoint_is_visible_in_the_account_data(): void
    {
        [, $ref] = $this->checkout();
        $this->assertSame('pending', $this->planStatus());
        $this->assertNull($this->me()->json('subscription'));

        $this->notify('payment.paid', $ref, 'evt_1')->assertOk()->assertJsonPath('status', 'processed');

        $me = $this->me()->assertOk();
        $me->assertJsonPath('subscription.status', 'active')->assertJsonPath('subscription.is_test', true);
        $this->assertSame('gold', $me->json('plan.slug'));
    }

    public function test_a_duplicate_notification_is_applied_once(): void
    {
        [, $ref] = $this->checkout();
        $this->notify('payment.paid', $ref, 'evt_1')->assertJsonPath('status', 'processed');
        $endsAt = Subscription::first()->ends_at;

        $this->notify('payment.paid', $ref, 'evt_1')->assertOk()->assertJsonPath('status', 'duplicate');

        $this->assertEquals($endsAt, Subscription::first()->ends_at);
        $this->assertSame(1, Subscription::count());
    }

    public function test_a_bad_or_missing_signature_changes_nothing(): void
    {
        [, $ref] = $this->checkout();

        $this->notify('payment.paid', $ref, 'evt_1', 'forged')->assertUnauthorized();
        $this->notify('payment.paid', $ref, 'evt_2', '')->assertUnauthorized();

        $this->assertSame('pending', $this->planStatus());
    }

    public function test_a_new_paid_subscription_replaces_the_previous_one(): void
    {
        [, $first] = $this->checkout();
        $this->notify('payment.paid', $first, 'evt_1');
        [, $second] = $this->checkout();
        $this->notify('payment.paid', $second, 'evt_2');

        $this->assertSame(1, Subscription::where('status', SubscriptionStatus::Active)->count());
        $this->assertSame(1, Subscription::where('status', SubscriptionStatus::Expired)->count());
    }

    public function test_failed_payment_pauses_an_active_plan_and_leaves_a_pending_one_pending(): void
    {
        [, $ref] = $this->checkout();
        $this->notify('payment.failed', $ref, 'evt_1');
        $this->assertSame('pending', $this->planStatus());

        $this->notify('payment.paid', $ref, 'evt_2');
        $this->notify('payment.failed', $ref, 'evt_3');

        $this->assertSame('past_due', $this->planStatus());
        $this->assertNull($this->me()->json('subscription'));
    }

    public function test_cancellation_and_expiry_are_reflected_and_a_late_paid_does_not_revive(): void
    {
        [, $ref] = $this->checkout();
        $this->notify('payment.paid', $ref, 'evt_1');

        $this->notify('subscription.cancelled', $ref, 'evt_2');
        $this->assertSame('cancelled', $this->planStatus());

        $this->notify('payment.paid', $ref, 'evt_3');
        $this->assertSame('cancelled', $this->planStatus());

        [, $ref2] = $this->checkout();
        $this->notify('payment.paid', $ref2, 'evt_4');
        $this->notify('subscription.expired', $ref2, 'evt_5');
        $this->assertSame('expired', $this->planStatus());
    }

    public function test_a_server_side_status_change_shows_on_the_next_read(): void
    {
        [$id, $ref] = $this->checkout();
        $this->notify('payment.paid', $ref, 'evt_1');
        $this->assertSame('active', $this->planStatus());

        Subscription::whereKey($id)->update(['ends_at' => now()->subDay()]);

        $this->assertNull($this->me()->json('subscription'));
    }

    public function test_checkout_is_refused_while_payments_are_off_or_for_a_free_plan(): void
    {
        $this->postJson('/api/subscriptions/checkout', ['plan_id' => 999999])->assertStatus(422);

        $this->switch('payments_enabled', '0');
        $this->postJson('/api/subscriptions/checkout', ['plan_id' => $this->plan->id])->assertForbidden();
        $this->notify('payment.paid', 'x', 'evt_1')->assertNotFound();
        $this->assertSame(0, Subscription::count());
    }

    public function test_a_non_subscriber_is_blocked_from_a_paid_feature_by_the_direct_api(): void
    {
        $this->switch('subscriptions_enabled', '1');
        \App\Domains\Team\Models\Team::factory()->create(['manager_id' => $this->user->id]);
        $payload = fn (int $i) => [
            'custom_terrain_name' => 'ملعب '.$i, 'start_time' => '20:00',
            'match_datetime' => now()->addDays($i)->addHours(2)->toDateTimeString(),
        ];

        $this->postJson('/api/manager/match-requests', $payload(1))->assertCreated();
        $this->postJson('/api/manager/match-requests', $payload(2))->assertCreated();
        $this->postJson('/api/manager/match-requests', $payload(3))->assertForbidden()->assertJsonPath('error', 'PLAN_LIMIT_REACHED');

        [, $ref] = $this->checkout();
        $this->notify('payment.paid', $ref, 'evt_1');
        $this->app->forgetInstance(\App\Domains\Subscription\Services\SubscriptionService::class);
        Sanctum::actingAs(User::find($this->user->id)); // a fresh request sees the new plan
        $this->postJson('/api/manager/match-requests', $payload(3))->assertCreated();
    }
}
