<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Shared\Base\Controller;
use App\Http\Requests\Admin\UpdateAdPlacementRequest;
use App\Models\AuditLog;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;

/**
 * Admin view of the ad placements (spec §3.3). No create or delete: keys are fixed by the clients that render them.
 * A placement serves nothing while the global `ads_enabled` switch is OFF, whatever its own state.
 */
class AdPlacementController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => AdPlacement::orderBy('id')->get(),
            'ads_enabled' => (bool) Setting::get('ads_enabled', false),
            'surfaces' => AdPlacement::SURFACES,
            'price_units' => AdPlacement::PRICE_UNITS,
        ]);
    }

    public function update(UpdateAdPlacementRequest $request, AdPlacement $placement): JsonResponse
    {
        $before = $placement->only(array_keys($request->validated()));
        $placement->update($request->validated());
        $after = $placement->only(array_keys($request->validated()));

        // Price and activation changes matter for money and display: keep the exact before/after.
        $changed = array_keys(array_diff_assoc(array_map('strval', $after), array_map('strval', $before)));
        if ($changed) {
            AuditLog::record('placement.updated', 'placement', $placement->id,
                array_intersect_key($before, array_flip($changed)) + ['key' => $placement->key],
                array_intersect_key($after, array_flip($changed)) + ['key' => $placement->key]);
        }

        return response()->json(['message' => 'تم حفظ المساحة', 'data' => $placement]);
    }
}
