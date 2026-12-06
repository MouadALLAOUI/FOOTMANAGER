<?php

namespace App\Domains\Subscription\Controllers;

use App\Domains\Shared\Base\Controller;
use App\Domains\Subscription\Models\Plan;
use App\Domains\Subscription\Resources\SubscriptionResource;
use App\Domains\Subscription\Services\SubscriptionService;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Sandbox checkout: opens a pending subscription and a test payment reference. Never available in production. */
class CheckoutController extends Controller
{
    public function __construct(private readonly SubscriptionService $subscriptions)
    {
    }

    public function store(Request $request): JsonResponse
    {
        if (app()->isProduction() || ! Setting::get('payments_enabled', false)) {
            return response()->json(['message' => 'Payments are not available.'], 403);
        }

        $data = $request->validate(['plan_id' => ['required', 'integer']]);
        $plan = Plan::active()->find($data['plan_id']);

        if (! $plan || (float) $plan->price <= 0) {
            return response()->json(['message' => 'This plan cannot be bought.'], 422);
        }

        $subscription = $this->subscriptions->startCheckout($request->user(), $plan, 'sandbox', true);

        return response()->json([
            'subscription' => new SubscriptionResource($subscription),
            'payment_reference' => $subscription->payment_reference,
        ], 201);
    }
}
