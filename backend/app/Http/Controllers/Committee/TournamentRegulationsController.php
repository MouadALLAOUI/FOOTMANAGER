<?php

namespace App\Http\Controllers\Committee;

use App\Domains\Shared\Base\Controller;
use App\Domains\Tournament\Models\Tournament;
use App\Domains\Tournament\Support\DefaultRegulations;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TournamentRegulationsController extends Controller
{
    use AuthorizesRequests;

    public function show(Tournament $tournament): JsonResponse
    {
        $this->authorize('view', $tournament);

        return response()->json(['data' => $this->payload($tournament)]);
    }

    public function update(Request $request, Tournament $tournament): JsonResponse
    {
        $this->authorize('manage', $tournament);

        $validated = $request->validate([
            'regulations' => ['required', 'array', 'max:60'],
            'regulations.*.key' => ['required', 'string', 'max:80'],
            'regulations.*.title' => ['required', 'string', 'max:120'],
            'regulations.*.body' => ['nullable', 'string', 'max:2000'],
            'regulations.*.source' => ['required', 'in:fifa,custom'],
            'regulations.*.enabled' => ['required', 'boolean'],
        ]);

        $tournament->regulations = array_values($validated['regulations']);
        $tournament->save();

        return response()->json(['data' => $this->payload($tournament->fresh())]);
    }

    /** Saved regulations, or the general defaults until the organizer saves their own. */
    private function payload(Tournament $tournament): array
    {
        return [
            'regulations' => $tournament->regulations ?? DefaultRegulations::items(),
            'defaults' => DefaultRegulations::items(),
            'is_customized' => $tournament->regulations !== null,
        ];
    }
}
