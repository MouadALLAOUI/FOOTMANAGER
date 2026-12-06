<?php

namespace App\Domains\Finance\Services;

use App\Domains\Finance\Models\CommissionRule;
use Carbon\CarbonInterface;

/** Works out what a rule would charge on one amount. Pure: reads nothing, writes nothing. */
class CommissionCalculator
{
    /**
     * @return array{eligible: bool, reason: ?string, commission: float, net: float, cap_applied: bool}
     *  reason (when not eligible): not_effective_yet | below_minimum | city_not_covered | exempt
     */
    public function calculate(CommissionRule $rule, float $amount, ?string $city, ?int $accountId, CarbonInterface $on): array
    {
        $none = fn (string $reason) => ['eligible' => false, 'reason' => $reason, 'commission' => 0.0, 'net' => round($amount, 2), 'cap_applied' => false];

        if ($rule->effective_from && $on->lt($rule->effective_from->startOfDay())) {
            return $none('not_effective_yet');
        }
        if ($accountId && in_array($accountId, $rule->exempt_user_ids ?? [], true)) {
            return $none('exempt');
        }
        if (! empty($rule->cities) && ! in_array($city, $rule->cities, true)) {
            return $none('city_not_covered');
        }
        if ($rule->min_amount !== null && $amount < (float) $rule->min_amount) {
            return $none('below_minimum');
        }

        $commission = $rule->kind === 'percent' ? $amount * (float) $rule->value / 100 : (float) $rule->value;
        $capApplied = $rule->cap !== null && $commission > (float) $rule->cap;
        if ($capApplied) {
            $commission = (float) $rule->cap;
        }
        // Never more than the amount itself.
        $commission = round(min($commission, $amount), 2);

        return ['eligible' => true, 'reason' => null, 'commission' => $commission, 'net' => round($amount - $commission, 2), 'cap_applied' => $capApplied];
    }
}
