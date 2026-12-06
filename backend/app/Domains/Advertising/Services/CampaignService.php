<?php

namespace App\Domains\Advertising\Services;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Shared\Exceptions\DomainException;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Campaign workflow. Each transition checks the state it starts from and writes one audit entry
 * with the status before and after.
 */
class CampaignService
{
    public function submit(AdCampaign $campaign): AdCampaign
    {
        $this->expect($campaign, [AdCampaign::DRAFT], 'لا يمكن إرسال هذه الحملة للمراجعة الآن');
        if (! $campaign->creative_path) {
            throw new DomainException('أضف صورة الإعلان قبل إرسال الحملة للمراجعة', 422);
        }
        $this->ensureAdvertiserActive($campaign);

        return $this->move($campaign, AdCampaign::PENDING, 'campaign.submitted', ['submitted_at' => now()]);
    }

    public function approve(AdCampaign $campaign, User $reviewer): AdCampaign
    {
        $this->expect($campaign, [AdCampaign::PENDING], 'الحملة ليست بانتظار المراجعة');
        $this->ensureAdvertiserActive($campaign);
        $this->ensureNotOver($campaign);

        return DB::transaction(function () use ($campaign, $reviewer) {
            $this->ensureRoom($campaign);

            return $this->move($campaign, AdCampaign::APPROVED, 'campaign.approved', [
                'reviewed_by' => $reviewer->id,
                'reviewed_at' => now(),
                'rejection_reason' => null,
            ]);
        });
    }

    public function reject(AdCampaign $campaign, User $reviewer, string $reason): AdCampaign
    {
        $this->expect($campaign, [AdCampaign::PENDING], 'الحملة ليست بانتظار المراجعة');

        return $this->move($campaign, AdCampaign::REJECTED, 'campaign.rejected', [
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
            'rejection_reason' => $reason,
        ]);
    }

    public function pause(AdCampaign $campaign): AdCampaign
    {
        if (! in_array($campaign->state, ['scheduled', 'active'], true)) {
            throw new DomainException('يمكن إيقاف حملة مجدولة أو نشطة فقط', 422);
        }

        return $this->move($campaign, AdCampaign::PAUSED, 'campaign.paused', ['paused_at' => now()]);
    }

    public function resume(AdCampaign $campaign): AdCampaign
    {
        $this->expect($campaign, [AdCampaign::PAUSED], 'الحملة ليست موقوفة');
        $this->ensureAdvertiserActive($campaign);
        $this->ensureNotOver($campaign);

        return DB::transaction(function () use ($campaign) {
            $this->ensureRoom($campaign);

            return $this->move($campaign, AdCampaign::APPROVED, 'campaign.resumed', ['paused_at' => null]);
        });
    }

    public function end(AdCampaign $campaign): AdCampaign
    {
        if (! in_array($campaign->state, ['scheduled', 'active', AdCampaign::PAUSED], true)) {
            throw new DomainException('لا يمكن إنهاء هذه الحملة', 422);
        }

        return $this->move($campaign, AdCampaign::COMPLETED, 'campaign.ended', ['ended_at' => now()]);
    }

    public function cancel(AdCampaign $campaign): AdCampaign
    {
        if (! in_array($campaign->state, [AdCampaign::DRAFT, AdCampaign::PENDING, AdCampaign::REJECTED, 'scheduled', AdCampaign::PAUSED], true)) {
            throw new DomainException('لا يمكن إلغاء حملة نشطة أو منتهية؛ أوقفها أو أنهِها', 422);
        }

        return $this->move($campaign, AdCampaign::CANCELLED, 'campaign.cancelled', ['ended_at' => now()]);
    }

    /** Approved campaigns this one would share its slot with: same placement, overlapping dates and city. */
    public function conflicts(AdCampaign $campaign)
    {
        return AdCampaign::query()
            ->with('advertiser:id,name')
            ->where('placement_id', $campaign->placement_id)
            ->where('status', AdCampaign::APPROVED)
            ->whereKeyNot($campaign->id)
            ->where('starts_at', '<', $campaign->ends_at)
            ->where('ends_at', '>', $campaign->starts_at)
            // A campaign without a city runs everywhere, so it meets every city.
            ->when($campaign->city, fn ($q, $city) => $q->where(fn ($w) => $w->whereNull('city')->orWhere('city', $city)))
            ->get(['id', 'advertiser_id', 'title', 'status', 'starts_at', 'ends_at', 'city', 'creative_path', 'creative_thumbnail_path']);
    }

    private function ensureRoom(AdCampaign $campaign): void
    {
        // Locking the placement row serialises approvals in one slot, so two admins cannot both take the last place.
        $placement = AdPlacement::whereKey($campaign->placement_id)->lockForUpdate()->firstOrFail();
        $conflicts = $this->conflicts($campaign);

        if ($conflicts->count() >= $placement->max_concurrent) {
            throw new HttpResponseException(response()->json([
                'message' => 'المساحة الإعلانية محجوزة في هذه الفترة',
                'conflicts' => $conflicts,
                'max_concurrent' => $placement->max_concurrent,
            ], 409));
        }
    }

    private function ensureNotOver(AdCampaign $campaign): void
    {
        if ($campaign->ends_at->lte(now())) {
            throw new DomainException('تاريخ نهاية الحملة قد مضى؛ عدّل التواريخ أولاً', 422);
        }
    }

    private function ensureAdvertiserActive(AdCampaign $campaign): void
    {
        if ($campaign->advertiser?->status !== Advertiser::STATUS_ACTIVE) {
            throw new DomainException('المعلن مؤرشف؛ أعد تفعيله أولاً', 422);
        }
    }

    private function expect(AdCampaign $campaign, array $statuses, string $message): void
    {
        if (! in_array($campaign->status, $statuses, true)) {
            throw new DomainException($message, 422);
        }
    }

    private function move(AdCampaign $campaign, string $status, string $action, array $extra = []): AdCampaign
    {
        $before = $campaign->state;
        $campaign->forceFill(['status' => $status] + $extra)->save();

        AuditLog::record($action, 'campaign', $campaign->id, ['state' => $before], array_filter([
            'state' => $campaign->state,
            'reason' => $extra['rejection_reason'] ?? null,
        ]));

        return $campaign;
    }
}
