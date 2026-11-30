<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Tournament\Models\FanQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminFanQuestionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', FanQuestion::STATUS_PENDING);

        $query = FanQuestion::query()->with(['tournament:id,name', 'author:id,name'])->latest();
        if ($status !== 'all') {
            $query->where('status', $status);
        }

        return response()->json(['questions' => $query->limit(100)->get()]);
    }

    public function approve(int $id): JsonResponse
    {
        $question = $this->pending($id);
        $question->update([
            'status' => FanQuestion::STATUS_APPROVED,
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'تمت الموافقة ونشر السؤال.']);
    }

    public function reject(int $id): JsonResponse
    {
        $question = $this->pending($id);
        $question->update([
            'status' => FanQuestion::STATUS_REJECTED,
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'تم رفض السؤال.']);
    }

    private function pending(int $id): FanQuestion
    {
        $question = FanQuestion::query()->findOrFail($id);

        if ($question->status !== FanQuestion::STATUS_PENDING) {
            throw new DomainException('هذا السؤال تمت مراجعته من قبل.');
        }

        return $question;
    }
}
