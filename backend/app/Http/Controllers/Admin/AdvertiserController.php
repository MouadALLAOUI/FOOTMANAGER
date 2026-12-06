<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Shared\Services\ImageThumbnailService;
use App\Http\Requests\Admin\StoreAdvertiserRequest;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Admin-only advertiser records (spec §3.2). No delete: archiving keeps every campaign and money record linked.
 * Every write here is logged by the admin.audit middleware (subject "advertiser").
 */
class AdvertiserController extends Controller
{
    public function __construct(private readonly ImageThumbnailService $thumbnail)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:100',
            'status' => ['nullable', Rule::in([Advertiser::STATUS_ACTIVE, Advertiser::STATUS_ARCHIVED, 'all'])],
            'category' => ['nullable', Rule::in(Advertiser::CATEGORIES)],
            'city' => 'nullable|string|max:100',
            'per_page' => 'nullable|integer|min:5|max:50',
        ]);

        $status = $data['status'] ?? Advertiser::STATUS_ACTIVE;

        $advertisers = Advertiser::query()
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($data['category'] ?? null, fn ($q, $v) => $q->where('category', $v))
            ->when($data['city'] ?? null, fn ($q, $v) => $q->where('city', $v))
            ->when($data['search'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$v}%")
                ->orWhere('contact_name', 'like', "%{$v}%")
                ->orWhere('phone', 'like', "%{$v}%")
                ->orWhere('email', 'like', "%{$v}%")))
            ->orderBy('name')
            ->paginate($data['per_page'] ?? 20);

        return response()->json($advertisers->toArray() + [
            'counts' => [
                'active' => Advertiser::where('status', Advertiser::STATUS_ACTIVE)->count(),
                'archived' => Advertiser::where('status', Advertiser::STATUS_ARCHIVED)->count(),
            ],
            'categories' => Advertiser::CATEGORIES,
            'scopes' => Advertiser::SCOPES,
        ]);
    }

    public function show(Advertiser $advertiser): JsonResponse
    {
        $history = AuditLog::query()
            ->with('actor:id,name')
            ->where('subject_type', 'advertiser')
            ->where('subject_id', $advertiser->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'actor_id', 'action', 'after', 'created_at']);

        return response()->json([
            'data' => $advertiser->load('creator:id,name'),
            'campaigns' => AdCampaign::query()
                ->with('placement:id,name')
                ->where('advertiser_id', $advertiser->id)
                ->orderByDesc('id')
                ->limit(50)
                ->get(['id', 'placement_id', 'title', 'status', 'starts_at', 'ends_at']),
            // Sponsorships and amounts are added when those modules land (plan steps 8, 10).
            'history' => $history,
        ]);
    }

    public function store(StoreAdvertiserRequest $request): JsonResponse
    {
        $advertiser = new Advertiser($this->payload($request));
        $advertiser->status = Advertiser::STATUS_ACTIVE;
        $advertiser->created_by = $request->user()->id;
        $this->applyLogo($advertiser, $request);
        $advertiser->save();

        // The middleware cannot know the new id; record the creation against it explicitly.
        AuditLog::record('advertiser.created', 'advertiser', $advertiser->id, null, ['name' => $advertiser->name]);

        return response()->json(['message' => 'تمت إضافة المعلن', 'data' => $advertiser], 201);
    }

    public function update(StoreAdvertiserRequest $request, Advertiser $advertiser): JsonResponse
    {
        if ($advertiser->status === Advertiser::STATUS_ARCHIVED) {
            throw new DomainException('أعد تفعيل المعلن قبل تعديله', 422);
        }

        $advertiser->fill($this->payload($request));
        $this->applyLogo($advertiser, $request);
        $advertiser->save();

        return response()->json(['message' => 'تم حفظ التعديلات', 'data' => $advertiser]);
    }

    public function archive(Advertiser $advertiser): JsonResponse
    {
        $advertiser->update(['status' => Advertiser::STATUS_ARCHIVED, 'archived_at' => now()]);

        return response()->json(['message' => 'تمت أرشفة المعلن', 'data' => $advertiser]);
    }

    public function restore(Advertiser $advertiser): JsonResponse
    {
        $advertiser->update(['status' => Advertiser::STATUS_ACTIVE, 'archived_at' => null]);

        return response()->json(['message' => 'أُعيد تفعيل المعلن', 'data' => $advertiser]);
    }

    private function payload(StoreAdvertiserRequest $request): array
    {
        $data = $request->safe()->except(['logo', 'remove_logo']);

        if (array_key_exists('links', $data)) {
            $data['links'] = array_filter($data['links'] ?? [], fn ($v) => filled($v)) ?: null;
        }
        if (array_key_exists('scope', $data) && $data['scope'] === null) {
            $data['scope'] = 'city';
        }

        return $data;
    }

    private function applyLogo(Advertiser $advertiser, StoreAdvertiserRequest $request): void
    {
        if ($request->hasFile('logo') || $request->boolean('remove_logo')) {
            Storage::disk('public')->delete(array_filter([$advertiser->logo_path, $advertiser->logo_thumbnail_path]));
            $advertiser->logo_path = null;
            $advertiser->logo_thumbnail_path = null;
        }

        if ($request->hasFile('logo')) {
            $stored = $this->thumbnail->storeWithThumbnail($request->file('logo'), 'advertisers');
            $advertiser->logo_path = $stored['path'];
            $advertiser->logo_thumbnail_path = $stored['thumbnail_path'];
        }
    }
}
