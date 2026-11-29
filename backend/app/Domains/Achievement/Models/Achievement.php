<?php

namespace App\Domains\Achievement\Models;

use App\Domains\Tournament\Models\Tournament;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Achievement extends Model
{
    /** Site showcase (home slider), separate from the player badge table `achievements`. */
    protected $table = 'site_achievements';

    protected $fillable = [
        'title',
        'description',
        'image_path',
        'achieved_on',
        'tournament_id',
        'is_published',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'achieved_on' => 'date',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function imageUrl(): string
    {
        return Storage::disk('public')->url($this->image_path);
    }
}
