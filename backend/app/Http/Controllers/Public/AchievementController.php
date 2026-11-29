<?php

namespace App\Http\Controllers\Public;

use App\Domains\Achievement\Models\Achievement;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;

class AchievementController extends Controller
{
    /** Published achievements for the home slider, newest first within the sort order. */
    public function index(): JsonResponse
    {
        $items = Achievement::query()
            ->with('tournament:id,name')
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->orderByDesc('achieved_on')
            ->limit(20)
            ->get()
            ->map(fn (Achievement $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'description' => $a->description,
                'image_url' => $a->imageUrl(),
                'achieved_on' => $a->achieved_on?->toDateString(),
                'tournament' => $a->tournament ? ['id' => $a->tournament->id, 'name' => $a->tournament->name] : null,
            ]);

        return response()->json(['data' => $items]);
    }
}
