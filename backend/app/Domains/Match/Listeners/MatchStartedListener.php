<?php

namespace App\Domains\Match\Listeners;

use App\Domains\Match\Events\MatchStarted;
use App\Domains\Match\Models\LiveMatchFollow;
use App\Domains\Match\Notifications\MatchStartedNotification;
use App\Domains\Notification\Services\NotificationService;
use App\Domains\Player\Models\Player;
use App\Domains\Shared\Support\TeamCache;
use App\Domains\Social\Services\TeamFollowerNotifier;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

class MatchStartedListener implements ShouldQueue
{
    use InteractsWithQueue;

    public function handle(MatchStarted $event): void
    {
        $teamIds = array_unique([
            $event->match->home_team_id,
            $event->match->away_team_id,
        ]);

        // Users already told through their team, so they are not notified twice.
        $notified = [];

        foreach ($teamIds as $teamId) {
            if (! $teamId) {
                continue;
            }

            TeamCache::flushTeam((int) $teamId);

            $userIds = Player::query()
                ->where('team_id', $teamId)
                ->whereNotNull('user_id')
                ->pluck('user_id');

            User::query()
                ->whereIn('id', $userIds)
                ->get()
                ->each(function (User $user) use ($event, $teamId, &$notified) {
                    $notified[$user->id] = true;
                    $user->notify(new MatchStartedNotification($event->match, (int) $teamId));
                });
        }

        // People who follow either team hear that its match has started.
        TeamFollowerNotifier::notify(
            $teamIds,
            array_keys($notified),
            'followed_team_started',
            'بدأت مباراة فريقك',
            TeamFollowerNotifier::fixture($event->match->home_team_id, $event->match->away_team_id),
            ['match_id' => $event->match->id],
            "/matches/details/{$event->match->id}",
        );

        // Followers of this live match link asked to hear when it starts.
        LiveMatchFollow::query()
            ->where('match_id', $event->match->id)
            ->pluck('user_id')
            ->reject(fn ($userId) => isset($notified[$userId]))
            ->each(function ($userId) use ($event) {
                NotificationService::push(
                    (int) $userId,
                    'live_match_started',
                    'بدأت المباراة',
                    'تابع المباراة مباشرة الآن.',
                    ['match_id' => $event->match->id],
                    "/matches/details/{$event->match->id}",
                );
            });
    }
}
