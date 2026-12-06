<?php

namespace App\Domains\Advertising\Services;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Models\Setting;
use Illuminate\Support\Facades\DB;

/**
 * Picks the ad to show in a placement and records views and clicks.
 * Nothing is served unless the global ads_enabled switch and the placement are both on.
 */
class AdDeliveryService
{
    public function enabled(): bool
    {
        return (bool) Setting::get('ads_enabled', false);
    }

    /** The campaign to show now, or null. With rotation (max_concurrent > 1) one running campaign is picked at random. */
    public function pick(string $placementKey, string $surface, ?string $city, string $sessionHash): ?AdCampaign
    {
        if (! $this->enabled()) {
            return null;
        }

        $placement = AdPlacement::where('key', $placementKey)->where('is_active', true)->first();
        if (! $placement || ! in_array($placement->surface, [$surface, 'both'], true)) {
            return null;
        }

        $today = now()->toDateString();

        return $this->running()
            ->with('advertiser:id,name')
            ->where('placement_id', $placement->id)
            ->where(fn ($q) => $q->whereNull('city')->when($city, fn ($w) => $w->orWhere('city', $city)))
            // Daily view limit per visit session.
            ->where(fn ($q) => $q->whereNull('frequency_cap')->orWhere('frequency_cap', '>', DB::table('ad_events')
                ->selectRaw('count(*)')
                ->whereColumn('ad_events.campaign_id', 'ad_campaigns.id')
                ->where('type', 'impression')
                ->where('session_hash', $sessionHash)
                ->where('day', $today)))
            ->inRandomOrder()
            ->first();
    }

    /** Records one view or click; repeats in the same session and day are ignored. Returns false when the ad is not live. */
    public function record(AdCampaign $campaign, string $type, string $surface, string $sessionHash, ?int $userId): bool
    {
        if (! $this->enabled() || ! $this->running()->whereKey($campaign->id)->exists()
            || ! AdPlacement::whereKey($campaign->placement_id)->where('is_active', true)->exists()) {
            return false;
        }

        DB::table('ad_events')->insertOrIgnore([
            'campaign_id' => $campaign->id,
            'placement_id' => $campaign->placement_id,
            'type' => $type,
            'user_id' => $userId,
            'session_hash' => $sessionHash,
            'surface' => $surface,
            'day' => now()->toDateString(),
            'created_at' => now(),
        ]);

        return true;
    }

    public static function hashSession(string $sid): string
    {
        return hash_hmac('sha256', $sid, (string) config('app.key'));
    }

    private function running()
    {
        $now = now();

        return AdCampaign::query()
            ->where('status', AdCampaign::APPROVED)
            ->where('starts_at', '<=', $now)
            ->where('ends_at', '>', $now)
            ->whereHas('advertiser', fn ($q) => $q->where('status', 'active'));
    }
}
