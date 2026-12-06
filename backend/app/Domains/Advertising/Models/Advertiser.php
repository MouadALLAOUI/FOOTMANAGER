<?php

namespace App\Domains\Advertising\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/** A business that buys ads or sponsorships. Contact details are admin-only and never sent to public endpoints. */
class Advertiser extends Model
{
    public const STATUS_ACTIVE = 'active';
    public const STATUS_ARCHIVED = 'archived';

    public const CATEGORIES = ['sports_store', 'sports_brand', 'food', 'telecom', 'health', 'education', 'local_business', 'other'];
    public const SCOPES = ['city', 'region', 'national'];

    protected $fillable = [
        'name', 'contact_name', 'phone', 'email', 'category', 'city', 'scope',
        'logo_path', 'logo_thumbnail_path', 'links', 'notes', 'status', 'archived_at', 'created_by',
    ];

    protected $appends = ['logo_url'];

    protected function casts(): array
    {
        return [
            'links' => 'array',
            'archived_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getLogoUrlAttribute(): ?string
    {
        return $this->logo_path ? Storage::disk('public')->url($this->logo_path) : null;
    }
}
