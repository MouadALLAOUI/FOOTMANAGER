<?php

namespace App\Domains\Subscription\Controllers;

use App\Domains\Shared\Base\Controller;
use App\Domains\Subscription\Models\Subscription;
use App\Domains\Subscription\Services\SubscriptionService;
use App\Models\Setting;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Receives sandbox payment notifications. Only a correctly signed message changes anything,
 * and each event id is applied once however many times the provider repeats it.
 */
class SandboxPaymentWebhookController extends Controller
{
    private const TYPES = [
        'payment.paid' => 'paid',
        'payment.failed' => 'failed',
        'subscription.cancelled' => 'cancelled',
        'subscription.expired' => 'expired',
    ];

    public function __construct(private readonly SubscriptionService $subscriptions)
    {
    }

    public function handle(Request $request): JsonResponse
    {
        $secret = (string) config('services.payments.sandbox_secret');

        if (app()->isProduction() || ! Setting::get('payments_enabled', false) || $secret === '') {
            return response()->json(['message' => 'Not available.'], 404);
        }

        $expected = hash_hmac('sha256', $request->getContent(), $secret);
        if (! hash_equals($expected, (string) $request->header('X-Signature'))) {
            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        $data = $request->validate([
            'event_id' => ['required', 'string', 'max:100'],
            'type' => ['required', 'in:'.implode(',', array_keys(self::TYPES))],
            'reference' => ['required', 'string', 'max:100'],
        ]);

        $subscription = Subscription::where('provider', 'sandbox')->where('payment_reference', $data['reference'])->first();
        if (! $subscription) {
            return response()->json(['message' => 'Unknown reference.'], 404);
        }

        try {
            DB::transaction(function () use ($data, $subscription) {
                DB::table('payment_events')->insert([
                    'provider' => 'sandbox', 'event_id' => $data['event_id'], 'type' => $data['type'],
                    'subscription_id' => $subscription->id, 'created_at' => now(),
                ]);
                $this->subscriptions->applyPaymentEvent($subscription, self::TYPES[$data['type']]);
            });
        } catch (QueryException $e) {
            if (DB::table('payment_events')->where('provider', 'sandbox')->where('event_id', $data['event_id'])->exists()) {
                return response()->json(['status' => 'duplicate']);
            }
            throw $e;
        }

        return response()->json(['status' => 'processed']);
    }
}
