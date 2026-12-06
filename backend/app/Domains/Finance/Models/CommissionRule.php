<?php

namespace App\Domains\Finance\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A future commission rule. Configured and simulated only; no code deducts money from it. */
class CommissionRule extends Model
{
    public const AREAS = ['booking', 'tournament_registration', 'sponsorship'];
    public const KINDS = ['percent', 'fixed'];

    protected $fillable = [
        'name', 'applies_to', 'kind', 'value', 'cap', 'min_amount', 'cities', 'exempt_user_ids',
        'effective_from', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:2',
            'cap' => 'decimal:2',
            'min_amount' => 'decimal:2',
            'cities' => 'array',
            'exempt_user_ids' => 'array',
            'effective_from' => 'date:Y-m-d',
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
