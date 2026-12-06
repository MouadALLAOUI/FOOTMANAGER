<?php

namespace App\Http\Controllers\Public;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Services\AdDeliveryService;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Public ad delivery and tracking. Returns no ad at all while ads are switched off. */
class AdController extends Controller
{
    public function __construct(private readonly AdDeliveryService $ads)
    {
    }

    public function show(Request $request): JsonResponse
    {
        $data = $this->validated($request, [
            'placement' => 'required|string|max:60',
            'city' => 'nullable|string|max:100',
        ]);

        $campaign = $this->ads->pick($data['placement'], $data['surface'], $data['city'] ?? null, AdDeliveryService::hashSession($data['sid']));

        // Only what the slot needs: no price, notes or advertiser contact.
        return response()->json(['data' => $campaign ? [
            'id' => $campaign->id,
            'image_url' => $campaign->creative_url,
            'alt' => $campaign->creative_alt ?: $campaign->advertiser?->name,
            'target_url' => $campaign->target_url,
            'advertiser' => $campaign->advertiser?->name,
        ] : null]);
    }

    public function impression(Request $request, AdCampaign $campaign): Response
    {
        return $this->track($request, $campaign, 'impression');
    }

    public function click(Request $request, AdCampaign $campaign): Response
    {
        return $this->track($request, $campaign, 'click');
    }

    private function track(Request $request, AdCampaign $campaign, string $type): Response
    {
        $data = $this->validated($request, []);
        $recorded = $this->ads->record($campaign, $type, $data['surface'], AdDeliveryService::hashSession($data['sid']), $request->user('sanctum')?->id);

        return response()->noContent($recorded ? 204 : 404);
    }

    private function validated(Request $request, array $rules): array
    {
        return $request->validate($rules + [
            // A random id the client keeps for the visit; only its keyed hash is stored.
            'sid' => 'required|string|min:16|max:64|regex:/^[A-Za-z0-9_-]+$/',
            'surface' => 'required|in:web,app',
        ]);
    }
}
