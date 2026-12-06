<?php

namespace App\Domains\Tournament\Models;

use App\Domains\Advertising\Models\Advertiser;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class TournamentSponsor extends \App\Domains\Shared\Base\Model
{
    use HasFactory;

    protected $fillable = [
        'tournament_id',
        'name',
        'logo_path',
        'logo_thumbnail_path',
        'link',
        'level',
        'order_index',
        'advertiser_id',
        'starts_at',
        'ends_at',
        'agreed_amount',
        'notes',
    ];

    protected $appends = ['logo_url'];

    protected function casts(): array
    {
        return [
            'order_index' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'agreed_amount' => 'decimal:2',
            'is_test' => 'boolean',
        ];
    }

    public function getLogoUrlAttribute(): ?string
    {
        // An admin sponsorship shows its advertiser's logo; a committee sponsor has its own.
        $path = $this->logo_path ?? $this->advertiser?->logo_path;

        return $path ? Storage::disk('public')->url($path) : null;
    }

    public function advertiser(): BelongsTo
    {
        return $this->belongsTo(Advertiser::class);
    }

    /** scheduled | active | ended | cancelled. A committee sponsor (no advertiser) is always active. */
    public function getStateAttribute(): string
    {
        if ($this->status === 'cancelled') {
            return 'cancelled';
        }

        return match (true) {
            $this->starts_at && now()->lt($this->starts_at) => 'scheduled',
            $this->ends_at && now()->gte($this->ends_at) => 'ended',
            default => 'active',
        };
    }

    public function scopeInState(Builder $query, string $state): Builder
    {
        $now = now();

        return match ($state) {
            'cancelled' => $query->where('status', 'cancelled'),
            'scheduled' => $query->where('status', 'active')->where('starts_at', '>', $now),
            'ended' => $query->where('status', 'active')->where('ends_at', '<=', $now),
            default => $query->where('status', 'active')->where('starts_at', '<=', $now)->where('ends_at', '>', $now),
        };
    }

    /**
     * What the public may see: every committee sponsor as before, and admin sponsorships
     * only while their display switch is on, inside their period, for an active advertiser.
     */
    public function scopePublicVisible(Builder $query): Builder
    {
        $display = (bool) Setting::get('sponsorships_display_enabled', false);
        $now = now();

        return $query->where(function (Builder $q) use ($display, $now) {
            $q->whereNull('advertiser_id');
            if ($display) {
                $q->orWhere(fn (Builder $w) => $w->whereNotNull('advertiser_id')
                    ->where('status', 'active')
                    ->where('starts_at', '<=', $now)
                    ->where('ends_at', '>', $now)
                    ->whereHas('advertiser', fn ($a) => $a->where('status', Advertiser::STATUS_ACTIVE)));
            }
        });
    }
    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class, 'tournament_id');
    }
}
