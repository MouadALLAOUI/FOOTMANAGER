<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Advertising\Models\Advertiser;
use App\Domains\Shared\Base\Controller;
use App\Domains\Shared\Exceptions\DomainException;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Models\TournamentSponsor;
use App\Http\Requests\Admin\StoreSponsorshipRequest;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Sponsorship agreements: an advertiser sponsors a tournament for a period (spec §3.5).
 * They are the tournament_sponsors rows that have an advertiser; committee sponsors are not listed here.
 * The amount is a record only; nothing is charged.
 */
class SponsorshipController extends Controller
{
    private const STATES = ['scheduled', 'active', 'ended', 'cancelled'];

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'state' => ['nullable', Rule::in(self::STATES)],
            'advertiser_id' => 'nullable|integer',
            'tournament_id' => 'nullable|integer',
            'per_page' => 'nullable|integer|min:5|max:50',
        ]);

        $base = TournamentSponsor::query()->whereNotNull('advertiser_id');

        $rows = (clone $base)
            ->with(['advertiser:id,name,logo_path', 'tournament:id,name'])
            ->when($data['state'] ?? null, fn ($q, $v) => $q->inState($v))
            ->when($data['advertiser_id'] ?? null, fn ($q, $v) => $q->where('advertiser_id', $v))
            ->when($data['tournament_id'] ?? null, fn ($q, $v) => $q->where('tournament_id', $v))
            ->orderByDesc('id')
            ->paginate($data['per_page'] ?? 20);

        return response()->json($rows->toArray() + [
            'counts' => collect(self::STATES)->mapWithKeys(fn ($s) => [$s => (clone $base)->inState($s)->count()]),
            'advertisers' => Advertiser::where('status', Advertiser::STATUS_ACTIVE)->orderBy('name')->get(['id', 'name']),
            'levels' => StoreSponsorshipRequest::LEVELS,
        ]);
    }

    /** Small picker for the form: the admin has no tournament list of its own. */
    public function tournaments(Request $request): JsonResponse
    {
        $search = (string) $request->query('search', '');

        return response()->json(['data' => Tournament::query()
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%'.addcslashes($search, '%_\\').'%'))
            ->orderByDesc('id')
            ->limit(20)
            ->get(['id', 'name'])]);
    }

    public function store(StoreSponsorshipRequest $request): JsonResponse
    {
        $data = $request->validated();
        $this->ensureAdvertiserActive($data['advertiser_id']);
        $this->ensureNoDuplicate(null, $data['advertiser_id'], $data['tournament_id'], $data['starts_at'], $data['ends_at']);

        $sponsorship = new TournamentSponsor($data);
        $sponsorship->name = Advertiser::whereKey($data['advertiser_id'])->value('name');
        $sponsorship->order_index = $data['level'] === 'featured_sponsor' ? 0 : 10;
        $sponsorship->forceFill(['status' => 'active', 'is_test' => true, 'created_by' => $request->user()->id])->save();

        AuditLog::record('sponsorship.created', 'sponsorship', $sponsorship->id, null, [
            'tournament_id' => $sponsorship->tournament_id,
            'advertiser_id' => $sponsorship->advertiser_id,
        ]);

        return response()->json(['message' => 'تمت إضافة الرعاية', 'data' => $this->load($sponsorship)], 201);
    }

    public function update(StoreSponsorshipRequest $request, TournamentSponsor $sponsorship): JsonResponse
    {
        $this->ensureAgreement($sponsorship);
        if ($sponsorship->status === 'cancelled') {
            throw new DomainException('الرعاية ملغاة ولا يمكن تعديلها', 422);
        }

        $sponsorship->fill($request->validated());
        $this->ensureNoDuplicate($sponsorship->id, $sponsorship->advertiser_id, $sponsorship->tournament_id, $sponsorship->starts_at, $sponsorship->ends_at);
        if ($sponsorship->isDirty('advertiser_id')) {
            $this->ensureAdvertiserActive($sponsorship->advertiser_id);
            $sponsorship->name = Advertiser::whereKey($sponsorship->advertiser_id)->value('name');
        }
        if ($sponsorship->isDirty('level')) {
            $sponsorship->order_index = $sponsorship->level === 'featured_sponsor' ? 0 : 10;
        }
        $sponsorship->save();

        return response()->json(['message' => 'تم حفظ التعديلات', 'data' => $this->load($sponsorship)]);
    }

    public function cancel(TournamentSponsor $sponsorship): JsonResponse
    {
        $this->ensureAgreement($sponsorship);
        if ($sponsorship->status === 'cancelled') {
            throw new DomainException('الرعاية ملغاة مسبقاً', 422);
        }

        $before = $sponsorship->state;
        $sponsorship->forceFill(['status' => 'cancelled'])->save();
        AuditLog::record('sponsorship.cancelled', 'sponsorship', $sponsorship->id, ['state' => $before], ['state' => 'cancelled']);

        return response()->json(['message' => 'تم إلغاء الرعاية', 'data' => $this->load($sponsorship)]);
    }

    private function load(TournamentSponsor $s): TournamentSponsor
    {
        return $s->load(['advertiser:id,name,logo_path', 'tournament:id,name'])->append('state');
    }

    private function ensureAgreement(TournamentSponsor $s): void
    {
        if (! $s->advertiser_id) {
            abort(404);
        }
    }

    private function ensureAdvertiserActive(int $id): void
    {
        if (Advertiser::whereKey($id)->value('status') !== Advertiser::STATUS_ACTIVE) {
            throw new DomainException('المعلن مؤرشف؛ أعد تفعيله أولاً', 422);
        }
    }

    /** The same advertiser cannot sponsor the same tournament twice in overlapping periods. */
    private function ensureNoDuplicate(?int $ignoreId, int $advertiserId, int $tournamentId, $start, $end): void
    {
        $exists = TournamentSponsor::query()
            ->where('advertiser_id', $advertiserId)
            ->where('tournament_id', $tournamentId)
            ->where('status', 'active')
            ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
            ->where('starts_at', '<', $end)
            ->where('ends_at', '>', $start)
            ->exists();

        if ($exists) {
            throw new DomainException('هذا المعلن يرعى البطولة نفسها في فترة متداخلة', 409);
        }
    }
}
