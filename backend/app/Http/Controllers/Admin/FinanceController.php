<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Finance\Services\AgreementLedger;
use App\Domains\Shared\Base\Controller;
use App\Models\AuditLog;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Test finance dashboard (spec §3.7): agreed amounts only; no invoices, no payment confirmation. */
class FinanceController extends Controller
{
    public function __construct(private readonly AgreementLedger $ledger)
    {
    }

    public function summary(): JsonResponse
    {
        return response()->json(['data' => $this->ledger->summary() + [
            'payments_enabled' => (bool) Setting::get('payments_enabled', false),
            // Nothing records a payment yet, so these figures can never confirm one.
            'paid_tracked' => false,
        ]]);
    }

    public function agreements(Request $request): JsonResponse
    {
        $data = $this->filters($request);

        $rows = $this->filtered($data)->orderByDesc('starts_at')->orderByDesc('id')->paginate($data['per_page'] ?? 20);

        return response()->json($rows->toArray());
    }

    public function export(Request $request): StreamedResponse
    {
        $data = $this->filters($request);
        $rows = $this->filtered($data)->orderByDesc('starts_at')->orderByDesc('id')->limit(5000)->get();
        AuditLog::record('finance.exported', 'finance', null, null, ['rows' => $rows->count(), 'type' => $data['type'] ?? 'all']);

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['type', 'advertiser', 'title', 'detail', 'starts_at', 'ends_at', 'agreed', 'paid', 'due', 'currency', 'test_data']);
            foreach ($rows as $r) {
                fputcsv($out, array_map([$this, 'safe'], [
                    $r->type, $r->advertiser, $r->title, $r->detail, $r->starts_at, $r->ends_at,
                    $r->amount, 0, $r->amount, $r->currency, $r->is_test ? 'yes' : 'no',
                ]));
            }
            fclose($out);
        }, 'finance-agreements-test.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function filters(Request $request): array
    {
        return $request->validate([
            'type' => ['nullable', Rule::in(['campaign', 'sponsorship'])],
            'advertiser_id' => 'nullable|integer',
            'per_page' => 'nullable|integer|min:5|max:50',
        ]);
    }

    private function filtered(array $data)
    {
        return $this->ledger->query()
            ->when($data['type'] ?? null, fn ($q, $v) => $q->where('a.type', $v))
            ->when($data['advertiser_id'] ?? null, fn ($q, $v) => $q->where('a.advertiser_id', $v));
    }

    /** Text typed by people must not run as a spreadsheet formula. */
    private function safe(mixed $v): mixed
    {
        return is_string($v) && $v !== '' && str_contains('=+-@', $v[0]) ? "'".$v : $v;
    }
}
