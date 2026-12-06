<?php

namespace App\Domains\Finance\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * The money agreed with advertisers, read from what already exists: running ad campaigns and
 * active sponsorships. It records nothing and issues no invoice. No payment is tracked yet,
 * so "paid" is always 0 and "due" equals "agreed".
 */
class AgreementLedger
{
    /** One row per agreement, campaigns and sponsorships together. */
    public function query(): Builder
    {
        $campaigns = DB::table('ad_campaigns as c')
            ->join('ad_placements as p', 'p.id', '=', 'c.placement_id')
            ->whereIn('c.status', ['approved', 'paused', 'completed'])
            ->selectRaw("'campaign' as type, c.id, c.advertiser_id, c.title, p.name as detail, c.starts_at, c.ends_at, c.agreed_price as amount, c.currency, c.is_test");

        $sponsorships = DB::table('tournament_sponsors as s')
            ->join('tournaments as t', 't.id', '=', 's.tournament_id')
            ->whereNotNull('s.advertiser_id')
            ->where('s.status', 'active')
            ->selectRaw("'sponsorship' as type, s.id, s.advertiser_id, t.name as title, s.level as detail, s.starts_at, s.ends_at, s.agreed_amount as amount, s.currency, s.is_test");

        return DB::query()
            ->fromSub($campaigns->unionAll($sponsorships), 'a')
            ->join('advertisers as adv', 'adv.id', '=', 'a.advertiser_id')
            ->select('a.*', 'adv.name as advertiser');
    }

    /** Totals, test data kept apart from real data. */
    public function summary(): array
    {
        $blocks = ['test' => $this->emptyBlock(), 'real' => $this->emptyBlock()];

        DB::query()->fromSub($this->query(), 'l')
            ->selectRaw('l.is_test, l.type, count(*) as n, coalesce(sum(l.amount), 0) as agreed')
            ->groupBy('l.is_test', 'l.type')
            ->get()
            ->each(function ($r) use (&$blocks) {
                $b = &$blocks[$r->is_test ? 'test' : 'real'];
                $b['count'] += $r->n;
                $b['agreed'] = round($b['agreed'] + (float) $r->agreed, 2);
                $b['due'] = $b['agreed'];
                $b['by_type'][$r->type] = ['count' => (int) $r->n, 'agreed' => round((float) $r->agreed, 2)];
            });

        $byAdvertiser = DB::query()->fromSub($this->query(), 'l')
            ->selectRaw('l.advertiser_id, l.advertiser, l.is_test, count(*) as n, coalesce(sum(l.amount), 0) as agreed')
            ->groupBy('l.advertiser_id', 'l.advertiser', 'l.is_test')
            ->orderByDesc('agreed')
            ->limit(10)
            ->get()
            ->map(fn ($r) => ['advertiser_id' => $r->advertiser_id, 'advertiser' => $r->advertiser, 'test' => (bool) $r->is_test, 'count' => (int) $r->n, 'agreed' => round((float) $r->agreed, 2)]);

        return $blocks + ['by_advertiser' => $byAdvertiser, 'currency' => 'MAD'];
    }

    private function emptyBlock(): array
    {
        return ['count' => 0, 'agreed' => 0.0, 'paid' => 0.0, 'due' => 0.0, 'by_type' => []];
    }
}
