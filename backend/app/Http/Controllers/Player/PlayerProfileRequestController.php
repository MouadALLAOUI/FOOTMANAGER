<?php

namespace App\Http\Controllers\Player;

use App\Domains\Player\Models\Player;
use App\Domains\Player\Models\PlayerProfileRequest;
use App\Domains\Shared\Base\Controller;
use App\Http\Requests\Player\StorePlayerProfileRequest;
use Illuminate\Http\JsonResponse;

class PlayerProfileRequestController extends Controller
{
    public function store(StorePlayerProfileRequest $request, Player $player): JsonResponse
    {
        $alreadyPending = PlayerProfileRequest::query()
            ->where('player_id', $player->id)
            ->where('status', PlayerProfileRequest::STATUS_PENDING)
            ->exists();

        if ($alreadyPending) {
            return response()->json([
                'message' => 'لديك طلب قيد المراجعة بالفعل. ستُخبرك الإدارة بعد التحقق منه.',
            ], 409);
        }

        $profileRequest = PlayerProfileRequest::create([
            ...$request->safe()->only(['height_cm', 'weight_kg', 'preferred_foot', 'phone']),
            'player_id' => $player->id,
            'user_id' => $request->user()->id,
            'status' => PlayerProfileRequest::STATUS_PENDING,
        ]);

        return response()->json([
            'message' => 'تم إرسال الطلب. ستُراجعه الإدارة بعد التحقق من هويتك، ثم تظهر بياناتك على ملفك.',
            'request' => ['id' => $profileRequest->id, 'status' => $profileRequest->status],
        ], 201);
    }
}
