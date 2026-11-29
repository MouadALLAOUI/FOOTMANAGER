<?php

namespace App\Http\Controllers\Public;

use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Models\City;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VisitorLocationController extends Controller
{
    /**
     * Nearest active city to the coordinates a visitor shared with their consent.
     * The coordinates are used for this single answer and are not stored.
     */
    public function nearest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $best = null;
        $bestDistance = INF;

        City::query()
            ->active()
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->get(['id', 'name', 'name_ar', 'slug', 'latitude', 'longitude'])
            ->each(function (City $city) use ($data, &$best, &$bestDistance) {
                $distance = self::haversineKm(
                    (float) $data['lat'],
                    (float) $data['lng'],
                    (float) $city->latitude,
                    (float) $city->longitude,
                );
                if ($distance < $bestDistance) {
                    $bestDistance = $distance;
                    $best = $city;
                }
            });

        if (! $best) {
            return response()->json(['data' => null]);
        }

        return response()->json(['data' => [
            'id' => $best->id,
            'name' => $best->name_ar ?: $best->name,
            'slug' => $best->slug,
            'distance_km' => round($bestDistance, 1),
        ]]);
    }

    private static function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earth = 6371;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return 2 * $earth * asin(min(1, sqrt($a)));
    }
}
