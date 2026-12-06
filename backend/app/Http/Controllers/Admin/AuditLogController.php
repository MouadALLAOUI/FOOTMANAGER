<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Shared\Base\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Read-only: audit entries cannot be edited or deleted through the API. */
class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'actor_id' => 'nullable|integer',
            'action' => 'nullable|string|max:100',
            'search' => 'nullable|string|max:100',
            'from' => 'nullable|date',
            'to' => 'nullable|date',
        ]);

        $logs = AuditLog::query()
            ->with('actor:id,name,email,role')
            ->when($data['actor_id'] ?? null, fn ($q, $v) => $q->where('actor_id', $v))
            ->when($data['action'] ?? null, fn ($q, $v) => $q->where('action', 'like', "%{$v}%"))
            ->when($data['search'] ?? null, fn ($q, $v) => $q->whereHas('actor', fn ($a) => $a->where('name', 'like', "%{$v}%")->orWhere('email', 'like', "%{$v}%")))
            ->when($data['from'] ?? null, fn ($q, $v) => $q->where('created_at', '>=', $v))
            ->when($data['to'] ?? null, fn ($q, $v) => $q->where('created_at', '<=', $v.' 23:59:59'))
            ->orderByDesc('id')
            ->paginate(30);

        return response()->json($logs);
    }
}
