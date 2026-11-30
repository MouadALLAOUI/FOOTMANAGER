<?php

namespace App\Http\Controllers\Public;

use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SiteVisitController extends Controller
{
    // The browser sends a random id it keeps locally. The server keeps only a keyed hash of it, once per day.
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'visitor_id' => 'required|string|min:16|max:64',
        ]);

        $hash = hash_hmac('sha256', $validated['visitor_id'], (string) config('app.key'));

        DB::table('site_visits')->insertOrIgnore([
            'visitor_hash' => $hash,
            'visit_date' => now()->toDateString(),
            'created_at' => now(),
        ]);

        Cache::forget('site_visits.summary');

        return response()->json($this->summaryPayload());
    }

    public function summary(): JsonResponse
    {
        return response()->json(Cache::remember('site_visits.summary', 60, fn () => $this->summaryPayload()));
    }

    private function summaryPayload(): array
    {
        return [
            'total' => (int) DB::table('site_visits')->distinct()->count('visitor_hash'),
            'today' => (int) DB::table('site_visits')->where('visit_date', now()->toDateString())->count(),
        ];
    }
}
