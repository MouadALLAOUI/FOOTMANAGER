<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Advertising\Services\CampaignService;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Shared\Services\ImageThumbnailService;
use App\Http\Requests\Admin\StoreAdCampaignRequest;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/** Ad campaigns (spec §3.3). Nothing here is billed or shown to the public while ads_enabled is off. */
class AdCampaignController extends Controller
{
    public function __construct(
        private readonly CampaignService $campaigns,
        private readonly ImageThumbnailService $thumbnail,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:100',
            'state' => ['nullable', Rule::in(AdCampaign::STATES)],
            'advertiser_id' => 'nullable|integer',
            'placement_id' => 'nullable|integer',
            'per_page' => 'nullable|integer|min:5|max:50',
        ]);

        $campaigns = AdCampaign::query()
            ->with(['advertiser:id,name,logo_path', 'placement:id,key,name,aspect_ratio'])
            ->when($data['state'] ?? null, fn ($q, $v) => $q->inState($v))
            ->when($data['advertiser_id'] ?? null, fn ($q, $v) => $q->where('advertiser_id', $v))
            ->when($data['placement_id'] ?? null, fn ($q, $v) => $q->where('placement_id', $v))
            ->when($data['search'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w
                ->where('title', 'like', "%{$v}%")
                ->orWhereHas('advertiser', fn ($a) => $a->where('name', 'like', "%{$v}%"))))
            ->orderByDesc('id')
            ->paginate($data['per_page'] ?? 20);

        $counts = [];
        foreach (AdCampaign::STATES as $state) {
            $counts[$state] = AdCampaign::query()->inState($state)->count();
        }

        return response()->json($campaigns->toArray() + [
            'counts' => $counts,
            'advertisers' => Advertiser::where('status', Advertiser::STATUS_ACTIVE)->orderBy('name')->get(['id', 'name']),
            'placements' => AdPlacement::orderBy('id')->get(['id', 'key', 'name', 'aspect_ratio', 'is_active', 'max_concurrent']),
        ]);
    }

    public function show(AdCampaign $campaign): JsonResponse
    {
        $campaign->load(['advertiser:id,name,status,logo_path', 'placement', 'creator:id,name', 'reviewer:id,name']);

        return response()->json([
            'data' => $campaign,
            // Shown before approving, so the reviewer sees what shares the slot.
            'conflicts' => in_array($campaign->status, [AdCampaign::PENDING, AdCampaign::PAUSED], true) ? $this->campaigns->conflicts($campaign) : [],
            'history' => AuditLog::query()
                ->with('actor:id,name')
                ->where('subject_type', 'campaign')
                ->where('subject_id', $campaign->id)
                ->orderByDesc('id')
                ->limit(50)
                ->get(['id', 'actor_id', 'action', 'before', 'after', 'created_at']),
        ]);
    }

    public function store(StoreAdCampaignRequest $request): JsonResponse
    {
        $campaign = new AdCampaign($request->safe()->except('creative'));
        $this->ensureAdvertiserActive($campaign->advertiser_id);
        $campaign->forceFill(['status' => AdCampaign::DRAFT, 'created_by' => $request->user()->id, 'timezone' => config('app.timezone')]);
        $this->applyCreative($campaign, $request);
        $campaign->save();

        AuditLog::record('campaign.created', 'campaign', $campaign->id, null, ['title' => $campaign->title]);

        return response()->json(['message' => 'تم إنشاء الحملة كمسودة', 'data' => $campaign], 201);
    }

    public function update(StoreAdCampaignRequest $request, AdCampaign $campaign): JsonResponse
    {
        if (! in_array($campaign->status, [AdCampaign::DRAFT, AdCampaign::REJECTED], true)) {
            throw new DomainException('يمكن تعديل المسودة أو الحملة المرفوضة فقط', 422);
        }

        $campaign->fill($request->safe()->except('creative'));
        if ($campaign->isDirty('advertiser_id')) {
            $this->ensureAdvertiserActive($campaign->advertiser_id);
        }
        // A rejected campaign that is edited goes back to draft, to be submitted again.
        $campaign->forceFill(['status' => AdCampaign::DRAFT, 'rejection_reason' => null]);
        $this->applyCreative($campaign, $request);
        $campaign->save();

        return response()->json(['message' => 'تم حفظ التعديلات', 'data' => $campaign]);
    }

    public function submit(AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->submit($campaign), 'أُرسلت الحملة للمراجعة');
    }

    public function approve(Request $request, AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->approve($campaign, $request->user()), 'تمت الموافقة على الحملة');
    }

    public function reject(Request $request, AdCampaign $campaign): JsonResponse
    {
        $data = $request->validate(['reason' => 'required|string|min:3|max:500'], ['reason.required' => 'اكتب سبب الرفض']);

        return $this->done($this->campaigns->reject($campaign, $request->user(), $data['reason']), 'تم رفض الحملة');
    }

    public function pause(AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->pause($campaign), 'تم إيقاف الحملة مؤقتاً');
    }

    public function resume(AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->resume($campaign), 'تم استئناف الحملة');
    }

    public function end(AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->end($campaign), 'تم إنهاء الحملة');
    }

    public function cancel(AdCampaign $campaign): JsonResponse
    {
        return $this->done($this->campaigns->cancel($campaign), 'تم إلغاء الحملة');
    }

    private function done(AdCampaign $campaign, string $message): JsonResponse
    {
        return response()->json(['message' => $message, 'data' => $campaign]);
    }

    private function ensureAdvertiserActive(int $advertiserId): void
    {
        if (Advertiser::whereKey($advertiserId)->value('status') !== Advertiser::STATUS_ACTIVE) {
            throw new DomainException('المعلن مؤرشف؛ أعد تفعيله أولاً', 422);
        }
    }

    private function applyCreative(AdCampaign $campaign, StoreAdCampaignRequest $request): void
    {
        if (! $request->hasFile('creative')) {
            return;
        }
        Storage::disk('public')->delete(array_filter([$campaign->creative_path, $campaign->creative_thumbnail_path]));
        $stored = $this->thumbnail->storeWithThumbnail($request->file('creative'), 'campaigns');
        $campaign->creative_path = $stored['path'];
        $campaign->creative_thumbnail_path = $stored['thumbnail_path'];
    }
}
