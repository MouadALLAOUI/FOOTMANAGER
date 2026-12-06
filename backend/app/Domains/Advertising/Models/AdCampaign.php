<?php

namespace App\Domains\Advertising\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * An advertiser's creative in one placement for a period.
 * `status` is the stored workflow; `state` adds scheduled / active / completed from the dates of an approved campaign,
 * so a campaign starts and ends on time without a scheduled job.
 */
class AdCampaign extends Model
{
    public const DRAFT = 'draft';
    public const PENDING = 'pending_review';
    public const APPROVED = 'approved';
    public const PAUSED = 'paused';
    public const REJECTED = 'rejected';
    public const CANCELLED = 'cancelled';
    public const COMPLETED = 'completed';

    /** Every state an admin can filter by (spec §3.3: the nine states). */
    public const STATES = ['draft', 'pending_review', 'approved', 'scheduled', 'active', 'paused', 'completed', 'rejected', 'cancelled'];

    protected $fillable = [
        'advertiser_id', 'placement_id', 'title', 'creative_alt', 'target_url', 'starts_at', 'ends_at', 'timezone',
        'city', 'agreed_price', 'currency', 'notes', 'frequency_cap',
    ];

    protected $appends = ['state', 'creative_url', 'creative_thumbnail_url'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'paused_at' => 'datetime',
            'ended_at' => 'datetime',
            'agreed_price' => 'decimal:2',
            'is_test' => 'boolean',
            'frequency_cap' => 'integer',
        ];
    }

    public function advertiser(): BelongsTo
    {
        return $this->belongsTo(Advertiser::class);
    }

    public function placement(): BelongsTo
    {
        return $this->belongsTo(AdPlacement::class, 'placement_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function getStateAttribute(): string
    {
        if ($this->status !== self::APPROVED) {
            return $this->status;
        }
        $now = now();

        return match (true) {
            $this->starts_at && $now->lt($this->starts_at) => 'scheduled',
            $this->ends_at && $now->gte($this->ends_at) => self::COMPLETED,
            default => 'active',
        };
    }

    /** The same derivation as getStateAttribute, as a query filter. */
    public function scopeInState(Builder $query, string $state): Builder
    {
        $now = now();

        return match ($state) {
            'scheduled' => $query->where('status', self::APPROVED)->where('starts_at', '>', $now),
            'active' => $query->where('status', self::APPROVED)->where('starts_at', '<=', $now)->where('ends_at', '>', $now),
            self::COMPLETED => $query->where(fn ($q) => $q->where('status', self::COMPLETED)
                ->orWhere(fn ($w) => $w->where('status', self::APPROVED)->where('ends_at', '<=', $now))),
            default => $query->where('status', $state),
        };
    }

    public function getCreativeUrlAttribute(): ?string
    {
        return $this->creative_path ? Storage::disk('public')->url($this->creative_path) : null;
    }

    public function getCreativeThumbnailUrlAttribute(): ?string
    {
        return $this->creative_thumbnail_path ? Storage::disk('public')->url($this->creative_thumbnail_path) : null;
    }
}
