<?php

namespace App\Domains\Advertising\Models;

use Illuminate\Database\Eloquent\Model;

/** Where an ad can appear. The key is fixed in code; the rest is admin data. */
class AdPlacement extends Model
{
    public const SURFACES = ['web', 'app', 'both'];
    public const PRICE_UNITS = ['week', 'month', 'tournament', 'agreement'];

    protected $fillable = [
        'name', 'description', 'surface', 'page', 'aspect_ratio', 'width', 'height', 'is_active',
        'reference_price', 'reference_price_max', 'price_unit', 'currency', 'max_concurrent', 'display_rules',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'width' => 'integer',
            'height' => 'integer',
            'max_concurrent' => 'integer',
            'reference_price' => 'decimal:2',
            'reference_price_max' => 'decimal:2',
        ];
    }
}
