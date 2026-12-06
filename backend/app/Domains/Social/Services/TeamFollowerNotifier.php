<?php

namespace App\Domains\Social\Services;

use App\Domains\Notification\Services\NotificationService;
use App\Domains\Social\Models\Follow;
use App\Domains\Team\Models\Team;

// Tells the people who follow a team about its match. Users in $exclude were already told, so they are skipped.
class TeamFollowerNotifier
{
    /**
     * @param  int[]  $teamIds
     * @param  int[]  $exclude
     * @return int[] the user ids that were notified
     */
    public static function notify(
        array $teamIds,
        array $exclude,
        string $type,
        string $title,
        string $body,
        array $data,
        string $link,
    ): array {
        $teamIds = array_values(array_unique(array_filter($teamIds)));

        if ($teamIds === []) {
            return [];
        }

        $userIds = Follow::query()
            ->where('followable_type', (new Team)->getMorphClass())
            ->whereIn('followable_id', $teamIds)
            ->pluck('follower_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->reject(fn (int $id) => in_array($id, array_map('intval', $exclude), true))
            ->values()
            ->all();

        foreach ($userIds as $userId) {
            NotificationService::push($userId, $type, $title, $body, $data, $link);
        }

        return $userIds;
    }

    /** "home ضد away" from the teams' names, for the notification body. */
    public static function fixture(?int $homeTeamId, ?int $awayTeamId): string
    {
        $names = Team::query()->whereIn('id', array_filter([$homeTeamId, $awayTeamId]))->pluck('name', 'id');

        return trim(($names[$homeTeamId] ?? '').' ضد '.($names[$awayTeamId] ?? ''));
    }
}
