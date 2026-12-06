<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Booking\Models\TerrainBooking;
use App\Domains\Finance\Models\CommissionRule;
use App\Domains\Finance\Services\CommissionCalculator;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Http\Requests\Admin\StoreCommissionRuleRequest;
use App\Models\AuditLog;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Future commission rules and their simulation (spec §3.6).
 * Nothing here deducts money or writes to a money table; simulations only read.
 */
class CommissionRuleController extends Controller
{
    public function __construct(private readonly CommissionCalculator $calculator)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['applies_to' => ['nullable', Rule::in(CommissionRule::AREAS)]]);

        return response()->json([
            'data' => CommissionRule::query()
                ->when($data['applies_to'] ?? null, fn ($q, $v) => $q->where('applies_to', $v))
                ->orderByDesc('is_active')->orderBy('applies_to')->orderByDesc('id')
                ->get(),
            'commissions_enabled' => (bool) Setting::get('commissions_enabled', false),
            'areas' => CommissionRule::AREAS,
        ]);
    }

    public function store(StoreCommissionRuleRequest $request): JsonResponse
    {
        $rule = new CommissionRule($request->validated());
        $rule->forceFill(['is_active' => false, 'created_by' => $request->user()->id])->save();
        AuditLog::record('commission_rule.created', 'commission_rule', $rule->id, null, ['name' => $rule->name, 'applies_to' => $rule->applies_to]);

        return response()->json(['message' => 'تمت إضافة القاعدة (غير مفعّلة)', 'data' => $rule], 201);
    }

    public function update(StoreCommissionRuleRequest $request, CommissionRule $rule): JsonResponse
    {
        $rule->fill($request->validated());
        if ($rule->is_active && $rule->isDirty('applies_to')) {
            throw new DomainException('أوقف القاعدة قبل تغيير نوع الحساب', 422);
        }
        $changed = collect($rule->getDirty())->mapWithKeys(fn ($v, $k) => [$k => ['from' => $rule->getOriginal($k), 'to' => $v]])->all();
        $rule->save();
        AuditLog::record('commission_rule.updated', 'commission_rule', $rule->id, null, ['changed' => $changed]);

        return response()->json(['message' => 'تم حفظ التعديلات', 'data' => $rule]);
    }

    /** Only one rule is active per area, so the simulator and later the real charge are never ambiguous. */
    public function activate(CommissionRule $rule): JsonResponse
    {
        DB::transaction(function () use ($rule) {
            $other = CommissionRule::where('applies_to', $rule->applies_to)->where('is_active', true)
                ->whereKeyNot($rule->id)->lockForUpdate()->first();
            if ($other) {
                throw new DomainException("القاعدة «{$other->name}» مفعّلة لهذا النوع؛ أوقفها أولاً", 409);
            }
            $rule->forceFill(['is_active' => true])->save();
        });
        AuditLog::record('commission_rule.activated', 'commission_rule', $rule->id, ['is_active' => false], ['is_active' => true]);

        return response()->json(['message' => 'تم تفعيل القاعدة (للمحاكاة فقط ما دامت العمولات موقوفة)', 'data' => $rule]);
    }

    public function deactivate(CommissionRule $rule): JsonResponse
    {
        $rule->forceFill(['is_active' => false])->save();
        AuditLog::record('commission_rule.deactivated', 'commission_rule', $rule->id, ['is_active' => true], ['is_active' => false]);

        return response()->json(['message' => 'تم إيقاف القاعدة', 'data' => $rule]);
    }

    /** What one transaction would be charged. A read: nothing is saved. */
    public function simulate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'applies_to' => ['required_without:rule_id', Rule::in(CommissionRule::AREAS)],
            'rule_id' => 'nullable|integer|exists:commission_rules,id',
            'amount' => 'required|numeric|min:0|max:10000000',
            'city' => 'nullable|string|max:100',
            'account_id' => 'nullable|integer',
        ]);

        // A named rule can be tried before it is activated; otherwise the active rule of the area is used.
        $rule = isset($data['rule_id'])
            ? CommissionRule::find($data['rule_id'])
            : CommissionRule::where('applies_to', $data['applies_to'])->where('is_active', true)->first();

        if (! $rule) {
            return response()->json(['data' => ['rule' => null, 'eligible' => false, 'reason' => 'no_active_rule', 'commission' => 0, 'net' => round((float) $data['amount'], 2), 'cap_applied' => false] + $this->notice()]);
        }

        $result = $this->calculator->calculate($rule, (float) $data['amount'], $data['city'] ?? null, $data['account_id'] ?? null, now());

        return response()->json(['data' => ['rule' => $rule->only(['id', 'name', 'applies_to', 'kind', 'value', 'cap', 'is_active'])] + $result + ['amount' => round((float) $data['amount'], 2)] + $this->notice()]);
    }

    /** What the rule would have earned on real bookings of the last days. Read-only. */
    public function projection(Request $request, CommissionRule $rule): JsonResponse
    {
        $days = (int) ($request->validate(['days' => 'nullable|integer|min:1|max:365'])['days'] ?? 30);
        if ($rule->applies_to !== 'booking') {
            throw new DomainException('المحاكاة على بيانات حقيقية متاحة لحجوزات الملاعب فقط حالياً', 422);
        }

        $from = now()->subDays($days)->toDateString();
        $totals = ['bookings' => 0, 'eligible' => 0, 'gross' => 0.0, 'commission' => 0.0, 'cap_applied' => 0, 'skipped' => []];

        TerrainBooking::query()
            ->with('terrain:id,city,owner_id')
            ->whereIn('status', ['approved', 'confirmed', 'completed'])
            ->where('booking_date', '>=', $from)
            ->where('total', '>', 0)
            ->cursor()
            ->each(function ($b) use ($rule, &$totals) {
                $r = $this->calculator->calculate($rule, (float) $b->total, $b->terrain?->city, $b->terrain?->owner_id, now());
                $totals['bookings']++;
                $totals['gross'] += (float) $b->total;
                if ($r['eligible']) {
                    $totals['eligible']++;
                    $totals['commission'] += $r['commission'];
                    $totals['cap_applied'] += $r['cap_applied'] ? 1 : 0;
                } else {
                    $totals['skipped'][$r['reason']] = ($totals['skipped'][$r['reason']] ?? 0) + 1;
                }
            });

        $totals['gross'] = round($totals['gross'], 2);
        $totals['commission'] = round($totals['commission'], 2);

        return response()->json(['data' => ['days' => $days, 'currency' => $rule->currency] + $totals + $this->notice()]);
    }

    private function notice(): array
    {
        return ['simulation' => true, 'commissions_enabled' => (bool) Setting::get('commissions_enabled', false)];
    }
}
