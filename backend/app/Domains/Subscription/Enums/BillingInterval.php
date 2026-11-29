<?php

namespace App\Domains\Subscription\Enums;

enum BillingInterval: string
{
    case Monthly = 'monthly';
    case Yearly = 'yearly';
    /** Paid per tournament organised; the subscription covers one tournament period. */
    case PerTournament = 'per_tournament';
}
