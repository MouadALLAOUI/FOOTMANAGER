<?php

namespace App\Http\Controllers\Admin;

use App\Domains\Achievement\Models\Achievement;
use App\Domains\Shared\Base\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AchievementController extends Controller
{
    public function index(): JsonResponse
    {
        $items = Achievement::query()
            ->with('tournament:id,name')
            ->orderBy('sort_order')
            ->orderByDesc('achieved_on')
            ->get()
            ->map(fn (Achievement $a) => $this->present($a));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, true);
        $path = $request->file('image')->store('achievements', 'public');

        $achievement = Achievement::query()->create($data + ['image_path' => $path]);

        return response()->json(['data' => $this->present($achievement->load('tournament:id,name'))], 201);
    }

    public function update(Request $request, Achievement $achievement): JsonResponse
    {
        $data = $this->validated($request, false);

        if ($request->hasFile('image')) {
            Storage::disk('public')->delete($achievement->image_path);
            $data['image_path'] = $request->file('image')->store('achievements', 'public');
        }

        $achievement->update($data);

        return response()->json(['data' => $this->present($achievement->fresh()->load('tournament:id,name'))]);
    }

    public function destroy(Achievement $achievement): JsonResponse
    {
        Storage::disk('public')->delete($achievement->image_path);
        $achievement->delete();

        return response()->json(['message' => 'deleted']);
    }

    private function validated(Request $request, bool $creating): array
    {
        $validated = $request->validate([
            'title' => [$creating ? 'required' : 'sometimes', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'achieved_on' => ['nullable', 'date'],
            'tournament_id' => ['nullable', 'integer', 'exists:tournaments,id'],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:999'],
            'image' => [$creating ? 'required' : 'sometimes', 'file', 'image', 'max:4096'],
        ]);

        unset($validated['image']);

        return $validated;
    }

    private function present(Achievement $a): array
    {
        return [
            'id' => $a->id,
            'title' => $a->title,
            'description' => $a->description,
            'image_url' => $a->imageUrl(),
            'achieved_on' => $a->achieved_on?->toDateString(),
            'tournament' => $a->tournament ? ['id' => $a->tournament->id, 'name' => $a->tournament->name] : null,
            'tournament_id' => $a->tournament_id,
            'is_published' => (bool) $a->is_published,
            'sort_order' => (int) $a->sort_order,
        ];
    }
}
