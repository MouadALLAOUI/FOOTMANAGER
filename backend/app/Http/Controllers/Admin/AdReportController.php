<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Shared\Base\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Views, clicks and click rate of one campaign (spec §3.3). Read-only; the CSV export is audited. */
class AdReportController extends Controller
{
    public function show(AdCampaign $campaign): JsonResponse
    {
        $days = $this->days($campaign);

        return response()->json(['data' => [
            'totals' => $this->totals($days->sum('impressions'), $days->sum('clicks')),
            'by_surface' => DB::table('ad_events')
                ->where('campaign_id', $campaign->id)
                ->selectRaw("surface, sum(type = 'impression') as impressions, sum(type = 'click') as clicks")
                ->groupBy('surface')
                ->get()
                ->map(fn ($r) => ['surface' => $r->surface] + $this->totals((int) $r->impressions, (int) $r->clicks))
                ->values(),
            'days' => $days->values(),
        ]]);
    }

    public function export(AdCampaign $campaign): StreamedResponse
    {
        $days = $this->days($campaign);
        AuditLog::record('campaign.report_exported', 'campaign', $campaign->id);

        return response()->streamDownload(function () use ($days) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // so Excel reads it as UTF-8
            fputcsv($out, ['day', 'impressions', 'clicks', 'ctr_percent']);
            // Only dates and counts: nothing typed by a person ends up in the file.
            foreach ($days as $d) {
                fputcsv($out, [$d['day'], $d['impressions'], $d['clicks'], $d['ctr']]);
            }
            fclose($out);
        }, "campaign-{$campaign->id}-report.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function days(AdCampaign $campaign)
    {
        return DB::table('ad_events')
            ->where('campaign_id', $campaign->id)
            ->selectRaw("day, sum(type = 'impression') as impressions, sum(type = 'click') as clicks")
            ->groupBy('day')
            ->orderBy('day')
            ->get()
            ->map(fn ($r) => ['day' => $r->day] + $this->totals((int) $r->impressions, (int) $r->clicks));
    }

    /** Click rate in percent; 0 when nothing was shown. */
    private function totals(int $impressions, int $clicks): array
    {
        return [
            'impressions' => $impressions,
            'clicks' => $clicks,
            'ctr' => $impressions > 0 ? round($clicks / $impressions * 100, 2) : 0,
        ];
    }
}
