<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Player\Models\PlayerProfileRequest;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminPlayerProfileRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', PlayerProfileRequest::STATUS_PENDING);

        $query = PlayerProfileRequest::query()->with(['player:id,name,height_cm,weight_kg,preferred_foot,phone', 'user:id,name,email'])->latest();

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        return response()->json(['requests' => $query->limit(100)->get()]);
    }

    public function approve(int $id): JsonResponse
    {
        DB::transaction(function () use ($id) {
            $profileRequest = PlayerProfileRequest::query()->lockForUpdate()->findOrFail($id);

            if ($profileRequest->status !== PlayerProfileRequest::STATUS_PENDING) {
                throw new DomainException('هذا الطلب تمت معالجته من قبل.');
            }

            $player = $profileRequest->player;
            $changes = array_filter([
                'height_cm' => $profileRequest->height_cm,
                'weight_kg' => $profileRequest->weight_kg,
                'preferred_foot' => $profileRequest->preferred_foot,
                'phone' => $profileRequest->phone,
            ], fn ($value) => $value !== null);

            $player->update($changes);

            $profileRequest->update([
                'status' => PlayerProfileRequest::STATUS_APPROVED,
                'reviewed_by' => auth()->id(),
                'reviewed_at' => now(),
            ]);
        });

        return response()->json(['message' => 'تمت الموافقة وتحديث بيانات اللاعب.']);
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);

        $profileRequest = PlayerProfileRequest::query()->findOrFail($id);

        if ($profileRequest->status !== PlayerProfileRequest::STATUS_PENDING) {
            throw new DomainException('هذا الطلب تمت معالجته من قبل.');
        }

        $profileRequest->update([
            'status' => PlayerProfileRequest::STATUS_REJECTED,
            'rejection_reason' => $data['reason'],
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'تم رفض الطلب.']);
    }
}
