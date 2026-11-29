<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Shared\Base\Controller;
use App\Domains\Subscription\Models\Feature;
use App\Http\Requests\Admin\StoreFeatureRequest;
use App\Http\Requests\Admin\UpdateFeatureRequest;
use Illuminate\Http\JsonResponse;

/**
 * Feature catalog: the features a plan can grant. Plans are configured in the plans page.
 */
class FeatureController extends Controller
{
    public function store(StoreFeatureRequest $request): JsonResponse
    {
        $feature = Feature::create([
            ...$request->safe()->only(['key', 'name', 'description', 'type', 'scope']),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return response()->json([
            'message' => 'تمت إضافة الميزة إلى الكتالوج.',
            'feature' => $feature,
        ], 201);
    }

    public function update(UpdateFeatureRequest $request, Feature $feature): JsonResponse
    {
        $feature->update($request->safe()->only(['name', 'description', 'scope', 'is_active']));

        return response()->json([
            'message' => 'تم تحديث الميزة.',
            'feature' => $feature->fresh(),
        ]);
    }

    public function destroy(Feature $feature): JsonResponse
    {
        if ($feature->plans()->exists()) {
            return response()->json([
                'message' => 'لا يمكن حذف ميزة مضافة إلى خطة. أزلها من الخطط أولاً أو عطّلها.',
            ], 409);
        }

        $feature->delete();

        return response()->json([
            'message' => 'تم حذف الميزة من الكتالوج.',
        ]);
    }
}
