<?php

namespace App\Http\Controllers\Public;

use App\Domains\Shared\Base\Controller;
use App\Domains\Tournament\Models\FanQuestion;
use App\Domains\Tournament\Models\Tournament;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FanQuestionController extends Controller
{
    /** Approved questions only. No author is shown. */
    public function index(Tournament $tournament): JsonResponse
    {
        $items = FanQuestion::query()
            ->where('tournament_id', $tournament->id)
            ->where('status', FanQuestion::STATUS_APPROVED)
            ->latest('reviewed_at')
            ->limit(20)
            ->get(['id', 'question', 'reviewed_at'])
            ->map(fn (FanQuestion $q) => ['id' => $q->id, 'question' => $q->question, 'at' => $q->reviewed_at?->toIso8601String()]);

        return response()->json(['data' => $items]);
    }

    /** A signed-in fan asks a question. It stays pending until an admin approves it. */
    public function store(Request $request, Tournament $tournament): JsonResponse
    {
        $data = $request->validate([
            'question' => ['required', 'string', 'min:8', 'max:300'],
        ]);

        // One pending question per fan per tournament keeps the review queue usable.
        $pending = FanQuestion::query()
            ->where('tournament_id', $tournament->id)
            ->where('user_id', $request->user()->id)
            ->where('status', FanQuestion::STATUS_PENDING)
            ->exists();

        if ($pending) {
            return response()->json(['message' => 'لديك سؤال بانتظار المراجعة بالفعل.'], 409);
        }

        FanQuestion::query()->create([
            'tournament_id' => $tournament->id,
            'user_id' => $request->user()->id,
            'question' => trim($data['question']),
            'status' => FanQuestion::STATUS_PENDING,
        ]);

        return response()->json(['message' => 'تم إرسال سؤالك. يُنشر بعد مراجعة الإدارة.'], 201);
    }
}
