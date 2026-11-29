<?php

namespace App\Http\Controllers\Public;

use App\Domains\Match\Models\FootballMatch;
use App\Domains\Match\Models\LiveMatchFollow;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveMatchFollowController extends Controller
{
    public function show(Request $request, FootballMatch $match): JsonResponse
    {
        return response()->json([
            'data' => ['subscribed' => LiveMatchFollow::query()
                ->where('user_id', $request->user()->id)
                ->where('match_id', $match->id)
                ->exists()],
        ]);
    }

    public function store(Request $request, FootballMatch $match): JsonResponse
    {
        LiveMatchFollow::query()->firstOrCreate([
            'user_id' => $request->user()->id,
            'match_id' => $match->id,
        ]);

        return response()->json(['data' => ['subscribed' => true]]);
    }

    public function destroy(Request $request, FootballMatch $match): JsonResponse
    {
        LiveMatchFollow::query()
            ->where('user_id', $request->user()->id)
            ->where('match_id', $match->id)
            ->delete();

        return response()->json(['data' => ['subscribed' => false]]);
    }
}
