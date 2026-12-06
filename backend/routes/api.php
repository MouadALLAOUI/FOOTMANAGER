<?php

use App\Domains\Booking\Controllers\BookingController as V1BookingController;
use App\Domains\Chat\Controllers\MatchChatController;
use App\Domains\Competition\Controllers\CompetitionController;
use App\Domains\Device\Controllers\DeviceController;
use App\Domains\Leaderboard\Controllers\LeaderboardController as PublicLeaderboardController;
use App\Domains\Leaderboard\Controllers\StatsController;
use App\Domains\Match\Controllers\LiveMatchController;
use App\Domains\Match\Controllers\MatchController;
use App\Domains\Notification\Controllers\NotificationController;
use App\Domains\Notification\Controllers\PushSubscriptionController;
use App\Domains\Player\Controllers\AchievementController;
use App\Domains\Player\Controllers\AvailabilityController;
use App\Domains\Player\Controllers\CareerController;
use App\Domains\Player\Controllers\DashboardController as PlayerDashboardController;
use App\Domains\Player\Controllers\EventsController;
use App\Domains\Player\Controllers\GalleryController;
use App\Domains\Player\Controllers\LeaderboardController as V1PlayerLeaderboardController;
use App\Domains\Player\Controllers\PerformanceController;
use App\Domains\Player\Controllers\ProfileController;
use App\Domains\Player\Controllers\ResourcesController;
use App\Domains\Player\Controllers\SecurityController;
use App\Domains\Player\Controllers\SettingsController as V1PlayerSettingsController;
use App\Domains\Player\Controllers\StatisticsController;
use App\Domains\Review\Controllers\PlayerReviewController;
use App\Domains\Review\Controllers\StadiumReviewController;
use App\Domains\Shared\Controllers\CityController;
use App\Domains\Shared\Controllers\HomeController;
use App\Domains\Social\Controllers\CommentController;
use App\Http\Controllers\Public\LiveMatchFollowController;
use App\Http\Controllers\Public\MatchReminderController;
use App\Domains\Social\Controllers\FavoriteController;
use App\Domains\Social\Controllers\FeedController;
use App\Domains\Social\Controllers\FollowController;
use App\Domains\Social\Controllers\ModerationController;
use App\Domains\Social\Controllers\ReactionController;
use App\Domains\Social\Controllers\SearchController;
use App\Domains\Stadium\Controllers\StadiumController as PublicStadiumController;
use App\Domains\Subscription\Controllers\CheckoutController;
use App\Domains\Subscription\Controllers\MySubscriptionController;
use App\Domains\Subscription\Controllers\SandboxPaymentWebhookController;
use App\Domains\Subscription\Controllers\PlansController;
use App\Domains\Team\Controllers\AttendanceController as V1AttendanceController;
use App\Http\Controllers\GenieController;
use App\Domains\Team\Controllers\CaptainController;
use App\Domains\Team\Controllers\PlayerController as V1PlayerController;
use App\Domains\Team\Controllers\TeamAnnouncementController;
use App\Domains\Team\Controllers\TeamController as V1TeamController;
use App\Domains\Team\Controllers\TeamDashboardController;
use App\Domains\Team\Controllers\TeamFixtureController;
use App\Domains\Team\Controllers\TeamFormationController;
use App\Domains\Team\Controllers\TeamGalleryController;
use App\Domains\Team\Controllers\TeamPageController;
use App\Domains\Team\Controllers\TeamProfileController as V1TeamProfileController;
use App\Domains\Team\Controllers\TeamStatisticsController;
use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AccountController;
use App\Http\Controllers\Admin\SubAdminController;
use App\Http\Controllers\Admin\CityController as AdminCityController;
use App\Http\Controllers\Admin\CommitteeApprovalController;
use App\Http\Controllers\Admin\ContactMessageController;
use App\Http\Controllers\Admin\FacilityController;
use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\AdminPlayerTeamRequestController;
use App\Http\Controllers\Admin\AdminPlayerProfileRequestController;
use App\Http\Controllers\Player\PlayerProfileRequestController;
use App\Http\Controllers\Public\FeaturedMatchVoteController;
use App\Http\Controllers\Public\FanQuestionController;
use App\Http\Controllers\Admin\AdminFanQuestionController;
use App\Http\Controllers\Admin\ManagerApprovalController;
use App\Http\Controllers\Admin\PlanController;
use App\Http\Controllers\Admin\FeatureController;
use App\Http\Controllers\Admin\PresetController;
use App\Http\Controllers\Admin\UserSubscriptionController;
use App\Http\Controllers\Admin\PlayerApprovalController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\TeamController as AdminTeamController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\OAuthController;
use App\Http\Controllers\Committee\CommitteeRefereeController;
use App\Http\Controllers\Committee\CommitteeTeamController;
use App\Http\Controllers\Committee\CommitteeTeamPlayerController;
use App\Http\Controllers\Committee\TournamentBracketController;
use App\Http\Controllers\Committee\TournamentBrandingController;
use App\Http\Controllers\Committee\TournamentController;
use App\Http\Controllers\Committee\TournamentDrawController;
use App\Http\Controllers\Committee\TournamentFixtureController;
use App\Http\Controllers\Committee\TournamentLeagueController;
use App\Http\Controllers\Committee\TournamentGalleryController;
use App\Http\Controllers\Committee\TournamentMatchEventController;
use App\Http\Controllers\Committee\TournamentPenaltyController;
use App\Http\Controllers\Committee\TournamentNewsController;
use App\Http\Controllers\Committee\TournamentPartnerController;
use App\Http\Controllers\Committee\TournamentResultController;
use App\Http\Controllers\Committee\TournamentFixtureLineupController;
use App\Http\Controllers\Committee\TournamentSquadController;
use App\Http\Controllers\Committee\TournamentStadiumController;
use App\Http\Controllers\Committee\TournamentStandingController;
use App\Http\Controllers\Committee\TournamentStatisticsController;
use App\Http\Controllers\Committee\TournamentTeamController;
use App\Http\Controllers\Committee\TournamentTeamDisciplineController;
use App\Http\Controllers\Committee\DelegatedMatchLinkController;
use App\Http\Controllers\Committee\TournamentContactController;
use App\Http\Controllers\Committee\TournamentRegulationsController;
use App\Http\Controllers\Committee\TournamentSponsorController;
use App\Http\Controllers\Manager\ManagerFixtureDisputeController;
use App\Http\Controllers\Manager\MatchFeedController;
use App\Http\Controllers\Manager\ManagerLineupController;
use App\Http\Controllers\Manager\MatchRequestController;
use App\Http\Controllers\Manager\MatchResultController;
use App\Http\Controllers\Public\PublicDelegatedMatchEntryController;
use App\Http\Controllers\Manager\ManagerTeamController;
use App\Http\Controllers\Manager\OnboardingController;
use App\Http\Controllers\Manager\PlayerController;
use App\Http\Controllers\Manager\PlayerRecruitController;
use App\Http\Controllers\Manager\PublicTeamController;
use App\Http\Controllers\Manager\TeamMembershipController;
use App\Http\Controllers\Manager\TeamProfileController;
use App\Http\Controllers\Manager\TournamentController as ManagerTournamentController;
use App\Http\Controllers\Manager\TournamentSquadController as ManagerTournamentSquadController;
use App\Http\Controllers\Player\PlayerController as PlayerProfileController;
use App\Http\Controllers\Public\LeaderboardController;
use App\Http\Controllers\Public\PlayerLeaderboardController;
use App\Http\Controllers\Public\PublicTeamJourneyController;
use App\Http\Controllers\Public\PublicTournamentController;
use App\Http\Controllers\Public\PublicLiveMatchDataController;
use App\Http\Controllers\Public\PresetController as PublicPresetController;
use App\Http\Controllers\Public\PublicTournamentLiveController;
use App\Http\Controllers\Public\TournamentRegistrationController;
use App\Http\Controllers\Public\PublicContactController;
use App\Http\Controllers\Public\PublicManagerController;
use App\Http\Controllers\Public\PublicTournamentContactController;
use App\Http\Controllers\Public\TeamProfileController as PublicTeamProfileController;
use App\Http\Controllers\Public\PlayerProfileController as PublicPlayerProfileController;
use App\Http\Controllers\Public\TerrainOwnerProfileController;
use App\Http\Controllers\Public\CommitteeMemberProfileController;
use App\Http\Controllers\Public\AchievementController as PublicAchievementController;
use App\Http\Controllers\Admin\AchievementController as AdminAchievementController;
use App\Http\Controllers\Public\MediaProxyController;
use App\Http\Controllers\Public\PlayerOfTheWeekController;
use App\Http\Controllers\Public\VisitorLocationController;
use App\Http\Controllers\Public\SiteVisitController;
use App\Http\Controllers\StadiumController;
use App\Http\Controllers\Terrain\BookingController;
use App\Http\Controllers\Terrain\DirectBookingController;
use App\Http\Controllers\Terrain\OwnerBookingController;
use App\Http\Controllers\Terrain\OwnerTerrainController;
use App\Http\Controllers\Terrain\SlotClosureController;
use App\Http\Controllers\Terrain\TerrainOwnerController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth');
Route::post('/register-terrain-owner', [AuthController::class, 'registerTerrainOwner'])->middleware('throttle:auth');
Route::post('/register-terrain-details', [AuthController::class, 'registerTerrainDetails'])->middleware('throttle:auth');
Route::post('/register-player', [AuthController::class, 'registerPlayer'])->middleware('throttle:auth');
Route::post('/register-committee', [AuthController::class, 'registerCommittee'])->middleware('throttle:auth');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');
Route::post('/check-account', [AuthController::class, 'checkAccount'])->middleware('throttle:auth');

// OAuth authentication (Google & Facebook)
Route::prefix('auth')->group(function () {
    Route::get('/{provider}/redirect', [OAuthController::class, 'redirect'])->whereIn('provider', ['google', 'facebook']);
    Route::get('/{provider}/callback', [OAuthController::class, 'callback'])->whereIn('provider', ['google', 'facebook']);
    Route::post('/{provider}/token', [OAuthController::class, 'tokenExchange'])->whereIn('provider', ['google', 'facebook'])->middleware('throttle:auth');
});

// Self-service password recovery
Route::post('/forgot-password', [\App\Http\Controllers\Auth\PasswordResetController::class, 'sendResetLink'])->middleware('throttle:password');
Route::post('/forgot-password/validate-token', [\App\Http\Controllers\Auth\PasswordResetController::class, 'validateToken'])->middleware('throttle:password');
Route::post('/reset-password', [\App\Http\Controllers\Auth\PasswordResetController::class, 'reset'])->middleware('throttle:password');

Route::get('/health', \App\Http\Controllers\HealthController::class);

// Public VAPID key for browser push subscription.
Route::get('/push/public-key', [PushSubscriptionController::class, 'publicKey']);

// Public live match data endpoint
Route::get('/live/{token}/data', [PublicLiveMatchDataController::class, 'data'])->middleware('throttle:120,1');
Route::post('/live/{token}/react', [PublicLiveMatchDataController::class, 'react'])->middleware('throttle:60,1');

Route::get('/teams/{team}/tournaments/journey', [PublicTeamJourneyController::class, 'show']);
Route::get('/teams/{team}/tournaments/{tournament}/journey', [PublicTeamJourneyController::class, 'show']);

Route::get('/search', [SearchController::class, 'search']);
Route::get('/search/suggest', [SearchController::class, 'suggest']);
Route::get('/search/popular', [SearchController::class, 'popular']);

Route::prefix('v1')->group(function () {
    Route::get('/registered-teams', [\App\Http\Controllers\Public\PublicRegisteredTeamsController::class, 'index']);
    Route::post('/friendly-matches/validate-challenge', [\App\Http\Controllers\Public\PublicRegisteredTeamsController::class, 'validateChallenge']);
    Route::get('/home', [HomeController::class, 'index']);
    Route::get('/plans', [PlansController::class, 'index']);
    Route::get('/stadiums', [PublicStadiumController::class, 'index']);
    Route::get('/stadiums/{stadium}', [PublicStadiumController::class, 'show']);
    Route::get('/matches', [MatchController::class, 'index']);
    Route::get('/live-matches', [MatchController::class, 'live']);
    Route::get('/live-tournament-matches', PublicTournamentLiveController::class);
    Route::get('/leaderboard', [PublicLeaderboardController::class, 'index']);
    Route::get('/search', [SearchController::class, 'search']);
    Route::get('/search/suggest', [SearchController::class, 'suggest']);
    Route::get('/search/popular', [SearchController::class, 'popular']);

    Route::get('/stats', [StatsController::class, 'index']);

    Route::get('/live', [LiveMatchController::class, 'index']);
    Route::get('/live/{match}', [LiveMatchController::class, 'show']);
    Route::get('/live/{token}/data', [PublicLiveMatchDataController::class, 'data'])->middleware('throttle:120,1');
    Route::post('/live/{token}/react', [PublicLiveMatchDataController::class, 'react'])->middleware('throttle:60,1');

    Route::get('/teams/{team}/page', [TeamPageController::class, 'show']);
    Route::get('/teams/{team}/tournaments/journey', [PublicTeamJourneyController::class, 'show']);
    Route::get('/teams/{team}/tournaments/{tournament}/journey', [PublicTeamJourneyController::class, 'show']);
    Route::get('/feed', [FeedController::class, 'index']);
    Route::get('/comments', [CommentController::class, 'index']);
    Route::get('/comments/{comment}/replies', [CommentController::class, 'replies']);
    Route::get('/players/{player}/reviews', [PlayerReviewController::class, 'index']);
    Route::get('/stadiums/{stadium}/reviews', [StadiumReviewController::class, 'index']);

    Route::get('/competitions', [CompetitionController::class, 'index']);
    Route::get('/competitions/{competition}', [CompetitionController::class, 'show']);
    Route::get('/competitions/{competition}/seasons', [CompetitionController::class, 'seasons']);
    Route::get('/competitions/{competition}/fixtures', [CompetitionController::class, 'fixtures']);
    Route::get('/competitions/{competition}/standings', [CompetitionController::class, 'standings']);

    Route::get('/tournaments', [PublicTournamentController::class, 'index']);
    Route::get('/tournaments/{tournament}', [PublicTournamentController::class, 'show']);
    Route::post('/tournaments/{tournament}/view', [PublicTournamentController::class, 'recordView'])->middleware('throttle:60,1');

    // Ads: empty while ads_enabled is off. Tracking is de-duplicated per visit session and day.
    Route::get('/ads', [\App\Http\Controllers\Public\AdController::class, 'show'])->middleware('throttle:120,1');
    Route::post('/ads/{campaign}/impression', [\App\Http\Controllers\Public\AdController::class, 'impression'])->whereNumber('campaign')->middleware('throttle:60,1');
    Route::post('/ads/{campaign}/click', [\App\Http\Controllers\Public\AdController::class, 'click'])->whereNumber('campaign')->middleware('throttle:30,1');
    Route::get('/tournaments/{tournament}/fixtures', [PublicTournamentController::class, 'fixtures']);
    Route::get('/tournaments/{tournament}/live', [PublicTournamentController::class, 'live']);
    Route::get('/tournaments/{tournament}/teams', [PublicTournamentController::class, 'teams']);
    Route::get('/tournaments/{tournament}/draw', [PublicTournamentController::class, 'draw']);
    Route::get('/tournaments/{tournament}/standings', [PublicTournamentController::class, 'standings']);
    Route::get('/tournaments/{tournament}/bracket', [PublicTournamentController::class, 'bracket']);
    Route::get('/tournaments/{tournament}/statistics', [PublicTournamentController::class, 'statistics']);
    Route::get('/tournaments/{tournament}/news', [PublicTournamentController::class, 'news']);
    Route::get('/tournaments/{tournament}/news/{news}', [PublicTournamentController::class, 'newsDetail']);
    Route::get('/tournaments/{tournament}/gallery', [PublicTournamentController::class, 'gallery']);
    Route::get('/tournaments/{tournament}/sponsors', [PublicTournamentController::class, 'sponsors']);
    Route::get('/tournaments/{tournament}/partners', [PublicTournamentController::class, 'partners']);
    Route::get('/tournaments/{tournament}/registration', [TournamentRegistrationController::class, 'availability']);
Route::post('/tournaments/{tournament}/join', [TournamentRegistrationController::class, 'joinRequest']);
    Route::get('/tournaments/{tournament}/matches/{match}', [PublicTournamentController::class, 'matchDetail']);
    Route::get('/tournaments/{tournament}/contact', [PublicTournamentContactController::class, 'contact']);
    Route::post('/tournaments/{tournament}/contact/messages', [PublicTournamentContactController::class, 'storeMessage'])->middleware('throttle:contact');

    Route::get('/contact', [PublicContactController::class, 'contact']);
    Route::post('/contact/messages', [PublicContactController::class, 'storeMessage'])->middleware('throttle:contact');

    Route::get('/managers/{managerId}', [PublicManagerController::class, 'show']);

    Route::get('/match-invitations/{token}', [\App\Http\Controllers\Public\MatchInvitationController::class, 'show']);
    Route::post('/match-invitations/{token}/apply-guest', [\App\Http\Controllers\Public\MatchInvitationController::class, 'applyGuest'])->middleware('throttle:match');

    // Delegated match recorder routes (mobile-first, unauthenticated, rate-limited)
    Route::middleware('throttle:60,1')->prefix('match-entry/{token}')->group(function () {
        Route::get('/', [PublicDelegatedMatchEntryController::class, 'show']);
        Route::get('/penalties', [PublicDelegatedMatchEntryController::class, 'penalties']);
        Route::post('/identify', [PublicDelegatedMatchEntryController::class, 'identify']);
        Route::post('/submit', [PublicDelegatedMatchEntryController::class, 'submit']);
        Route::post('/players', [PublicDelegatedMatchEntryController::class, 'addPlayer']);
    });

    Route::get('/teams/{team}/profile', [PublicTeamProfileController::class, 'show']);
    Route::get('/players/{player}', [PublicPlayerProfileController::class, 'show']);
    Route::get('/players/{player}/profile', [PublicPlayerProfileController::class, 'show']);
    Route::middleware('auth:sanctum')->post('/players/{player}/profile-requests', [PlayerProfileRequestController::class, 'store']);

    Route::get('/featured-match', [FeaturedMatchVoteController::class, 'show']);
    Route::get('/tournaments/{tournament}/questions', [FanQuestionController::class, 'index']);
    Route::middleware(['auth:sanctum', 'throttle:5,1'])->post('/tournaments/{tournament}/questions', [FanQuestionController::class, 'store']);
    Route::middleware(['auth:sanctum', 'throttle:30,1'])->post('/matches/{match}/vote', [FeaturedMatchVoteController::class, 'vote']);
    Route::get('/terrain-owners/{id}/profile', [TerrainOwnerProfileController::class, 'show']);
    Route::get('/committee-members/{id}/profile', [CommitteeMemberProfileController::class, 'show']);
    Route::get('/media/proxy', [MediaProxyController::class, 'proxy']);
    Route::get('/achievements', [PublicAchievementController::class, 'index']);
    Route::get('/player-of-the-week', [PlayerOfTheWeekController::class, 'show']);
    Route::get('/location/nearest', [VisitorLocationController::class, 'nearest'])->middleware('throttle:60,1');
    Route::post('/visits', [SiteVisitController::class, 'store'])->middleware('throttle:30,1');
    Route::get('/visits/summary', [SiteVisitController::class, 'summary'])->middleware('throttle:60,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/devices', [DeviceController::class, 'index']);
        Route::post('/devices', [DeviceController::class, 'store']);
        Route::delete('/devices', [DeviceController::class, 'destroyByToken']);
        Route::delete('/devices/{device}', [DeviceController::class, 'destroy']);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('/notifications/preferences', [NotificationController::class, 'preferences']);
        Route::put('/notifications/preferences', [NotificationController::class, 'updatePreferences']);
        Route::match(['put', 'post'], '/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
        Route::match(['put', 'post'], '/notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);
        Route::match(['put', 'patch'], '/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::put('/notifications/{id}/pin', [NotificationController::class, 'togglePin']);
        Route::put('/notifications/{id}/important', [NotificationController::class, 'toggleImportant']);
        Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);

        // Live match link: follow a match to be notified when it starts
        Route::get('/live/{match}/follow', [LiveMatchFollowController::class, 'show']);
        Route::post('/live/{match}/follow', [LiveMatchFollowController::class, 'store']);
        Route::delete('/live/{match}/follow', [LiveMatchFollowController::class, 'destroy']);

        // Match 12-Hour Reminders
        Route::post('/matches/reminders', [MatchReminderController::class, 'store']);
        Route::post('/matches/reminders/cancel', [MatchReminderController::class, 'cancel']);
        Route::get('/matches/reminders/active', [MatchReminderController::class, 'active']);
    });

    Route::middleware(['auth:sanctum', 'module.maintenance:tournaments'])->group(function () {
        Route::get('/tournaments/{tournament}/registration/me', [TournamentRegistrationController::class, 'me']);
        Route::get('/tournaments/{tournament}/me', [TournamentRegistrationController::class, 'me']);

        Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
            Route::post('/tournaments/{tournament}/registration', [TournamentRegistrationController::class, 'register']);
            Route::delete('/tournaments/{tournament}/registration', [TournamentRegistrationController::class, 'destroy']);
        });
    });

    Route::middleware(['auth:sanctum', 'user.approved', 'activity.not_locked', 'module.maintenance:bookings', 'throttle:booking'])->prefix('bookings')->group(function () {
        Route::post('/confirm', [V1BookingController::class, 'confirm']);
        Route::post('/{booking}/payment-intent', [V1BookingController::class, 'paymentIntent']);
        Route::post('/{booking}/cancel', [V1BookingController::class, 'cancel']);
    });

    Route::middleware(['auth:sanctum', 'user.approved', 'module.maintenance:bookings'])->prefix('bookings')->group(function () {
        Route::get('/history', [V1BookingController::class, 'history']);
        Route::get('/upcoming', [V1BookingController::class, 'upcoming']);
        Route::get('/{booking}', [V1BookingController::class, 'show']);
        Route::get('/{booking}/receipt', [V1BookingController::class, 'receipt']);
    });

    // Manager onboarding wizard (accessible immediately after registration)
    Route::middleware(['auth:sanctum'])->prefix('manager/onboarding')->group(function () {
        Route::get('/status', [OnboardingController::class, 'status']);
        Route::post('/team', [OnboardingController::class, 'updateTeam']);
        Route::post('/schedule', [OnboardingController::class, 'saveSchedule']);
        Route::post('/tournament-agreement', [OnboardingController::class, 'saveTournamentAgreement']);
        Route::post('/players', [OnboardingController::class, 'savePlayers']);
        Route::post('/complete', [OnboardingController::class, 'complete']);
    });

    Route::middleware(['auth:sanctum', 'manager.approved', 'module.maintenance:teams'])->prefix('manager/team')->group(function () {
        Route::get('/', [V1TeamProfileController::class, 'show']);

        Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
            Route::put('/', [V1TeamProfileController::class, 'update']);
            Route::post('/logo', [V1TeamProfileController::class, 'uploadLogo']);
            Route::post('/cover', [V1TeamProfileController::class, 'uploadCover']);
        });

        Route::get('/gallery', [TeamGalleryController::class, 'index']);

        Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
            Route::post('/gallery', [TeamGalleryController::class, 'store']);
            Route::post('/gallery/reorder', [TeamGalleryController::class, 'reorder']);
            Route::put('/gallery/{image}/cover', [TeamGalleryController::class, 'setCover']);
            Route::delete('/gallery/{image}', [TeamGalleryController::class, 'destroy']);
        });

        Route::get('/statistics', [TeamStatisticsController::class, 'index']);

        Route::get('/fixtures/upcoming', [TeamFixtureController::class, 'upcoming']);
        Route::get('/fixtures/history', [TeamFixtureController::class, 'history']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/attendance', [V1AttendanceController::class, 'store']);
        });

        Route::get('/attendance', [V1AttendanceController::class, 'index']);

        // Team formations (multi-formation CRUD)
        Route::get('/formations', [TeamFormationController::class, 'index']);
        Route::get('/formation-presets', [TeamFormationController::class, 'presets']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/formations', [TeamFormationController::class, 'store']);
            Route::put('/formations/{formation}', [TeamFormationController::class, 'update']);
            Route::delete('/formations/{formation}', [TeamFormationController::class, 'destroy']);
            Route::post('/formation-presets', [TeamFormationController::class, 'storePreset']);
            Route::put('/formation-presets/{preset}', [TeamFormationController::class, 'updatePreset']);
            Route::delete('/formation-presets/{preset}', [TeamFormationController::class, 'destroyPreset']);
        });

        Route::get('/formations/{formation}', [TeamFormationController::class, 'show']);

        // Legacy single-formation endpoints (team's active formation)
        Route::get('/formation', [TeamFormationController::class, 'legacyShow']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::put('/formation', [TeamFormationController::class, 'legacyUpdate']);
            Route::put('/captain/{player}', [CaptainController::class, 'assignCaptain']);
            Route::put('/vice-captain/{player}', [CaptainController::class, 'assignViceCaptain']);
            Route::delete('/captain', [CaptainController::class, 'removeCaptain']);
            Route::delete('/vice-captain', [CaptainController::class, 'removeViceCaptain']);
        });

        Route::get('/announcements', [TeamAnnouncementController::class, 'index']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/announcements', [TeamAnnouncementController::class, 'store']);
        });

        Route::get('/announcements/{announcement}', [TeamAnnouncementController::class, 'show']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::put('/announcements/{announcement}', [TeamAnnouncementController::class, 'update']);
            Route::delete('/announcements/{announcement}', [TeamAnnouncementController::class, 'destroy']);
        });

        Route::get('/dashboard', [TeamDashboardController::class, 'index']);

        Route::get('/players', [V1PlayerController::class, 'index']);
        Route::get('/players/{player}', [V1PlayerController::class, 'show']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/players', [V1PlayerController::class, 'store']);
            Route::put('/players/{player}', [V1PlayerController::class, 'update']);
            Route::delete('/players/{player}', [V1PlayerController::class, 'destroy']);
        });
    });

    // Spec alias: /api/v1/team/statistics -> same as /api/v1/manager/team/statistics
    Route::middleware(['auth:sanctum', 'manager.approved', 'module.maintenance:teams'])->group(function () {
        Route::get('/team/statistics', [TeamStatisticsController::class, 'index']);
    });

    Route::middleware(['auth:sanctum', 'manager.approved', 'activity.not_locked', 'module.maintenance:matches', 'throttle:match-live'])->prefix('live')->group(function () {
        Route::post('/{match}/start', [LiveMatchController::class, 'start']);
        Route::post('/{match}/pause', [LiveMatchController::class, 'pause']);
        Route::post('/{match}/resume', [LiveMatchController::class, 'resume']);
        Route::put('/{match}/minute', [LiveMatchController::class, 'setMinute']);
        Route::post('/{match}/finish', [LiveMatchController::class, 'finish']);
        Route::post('/{match}/cancel', [LiveMatchController::class, 'cancel']);
        Route::post('/{match}/postpone', [LiveMatchController::class, 'postpone']);

        Route::post('/{match}/events', [LiveMatchController::class, 'storeEvent']);
        Route::put('/events/{event}', [LiveMatchController::class, 'updateEvent']);
        Route::delete('/events/{event}', [LiveMatchController::class, 'destroyEvent']);

        Route::put('/{match}/statistics', [LiveMatchController::class, 'updateStatistics']);
        Route::put('/{match}/lineup', [LiveMatchController::class, 'setLineup']);
        Route::put('/{match}/performance', [LiveMatchController::class, 'setPerformance']);
        Route::post('/{match}/mvp', [LiveMatchController::class, 'awardMvp']);
    });

    Route::middleware(['auth:sanctum', 'user.approved'])->prefix('team')->group(function () {
        Route::get('/', [V1TeamController::class, 'profile']);
        Route::get('/gallery', [V1TeamController::class, 'gallery']);
        Route::get('/fixtures/upcoming', [V1TeamController::class, 'upcoming']);
        Route::get('/fixtures/history', [V1TeamController::class, 'history']);
        Route::get('/announcements', [V1TeamController::class, 'announcements']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/announcements/{announcement}/read', [TeamAnnouncementController::class, 'markRead']);
        });
    });

    Route::middleware(['auth:sanctum', 'module.maintenance:players'])->prefix('player')->group(function () {
        Route::get('/leaderboard', [V1PlayerLeaderboardController::class, 'index']);
        Route::get('/profiles/{userId}', [ProfileController::class, 'showUser']);
        Route::get('/profiles/{userId}/gallery', [GalleryController::class, 'indexForUser']);
        Route::get('/profiles/{userId}/career', [CareerController::class, 'historyForUser']);
        Route::get('/profiles/{userId}/achievements', [AchievementController::class, 'forUser']);

        Route::middleware('player.approved')->group(function () {
            Route::get('/dashboard', [PlayerDashboardController::class, 'index']);

            Route::get('/profile', [ProfileController::class, 'show']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::put('/profile', [ProfileController::class, 'update']);
                Route::post('/profile/photo', [ProfileController::class, 'uploadPhoto']);
                Route::post('/profile/cover', [ProfileController::class, 'uploadCover']);
                Route::put('/profile/availability-status', [ProfileController::class, 'setAvailabilityStatus']);
            });

            Route::get('/gallery', [GalleryController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::post('/gallery', [GalleryController::class, 'store']);
                Route::post('/gallery/reorder', [GalleryController::class, 'reorder']);
                Route::put('/gallery/{image}/cover', [GalleryController::class, 'setCover']);
                Route::put('/gallery/{image}', [GalleryController::class, 'update']);
                Route::delete('/gallery/{image}', [GalleryController::class, 'destroy']);
            });

            Route::get('/statistics', [StatisticsController::class, 'index']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/statistics/sync', [StatisticsController::class, 'sync']);
            });

            Route::get('/statistics/ratings', [StatisticsController::class, 'ratings']);

            Route::get('/career', [CareerController::class, 'history']);
            Route::get('/career/transfers', [CareerController::class, 'transfers']);

            Route::get('/availability', [AvailabilityController::class, 'index']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/availability', [AvailabilityController::class, 'store']);
                Route::put('/availability/{slot}', [AvailabilityController::class, 'update']);
                Route::delete('/availability/{slot}', [AvailabilityController::class, 'destroy']);
            });

            Route::get('/achievements', [AchievementController::class, 'index']);
            Route::get('/achievements/unlocked', [AchievementController::class, 'unlocked']);

            Route::get('/performance', [PerformanceController::class, 'recent']);
            Route::get('/performance/heatmap', [PerformanceController::class, 'heatmap']);
            Route::get('/performance/positions', [PerformanceController::class, 'positionBreakdown']);
            Route::get('/performance/best', [PerformanceController::class, 'best']);
            Route::get('/performance/form', [PerformanceController::class, 'form']);

            Route::get('/settings', [V1PlayerSettingsController::class, 'show']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/settings', [V1PlayerSettingsController::class, 'update']);
            });

            Route::get('/resources', [ResourcesController::class, 'index']);
            Route::get('/events', [EventsController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:password'])->group(function () {
                Route::post('/security/password', [SecurityController::class, 'updatePassword']);
            });

            Route::get('/security/sessions', [SecurityController::class, 'sessions']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::delete('/security/sessions/{tokenId}', [SecurityController::class, 'revokeSession']);
                Route::post('/security/sessions/revoke-others', [SecurityController::class, 'revokeOtherSessions']);
            });
        });
    });

    Route::middleware(['auth:sanctum', 'user.approved', 'module.maintenance:social'])->prefix('social')->group(function () {
        Route::get('/search', [SearchController::class, 'search']);
        Route::get('/search/suggest', [SearchController::class, 'suggest']);
        Route::get('/search/recent', [SearchController::class, 'recent']);
        Route::get('/search/popular', [SearchController::class, 'popular']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/comments', [CommentController::class, 'store']);
            Route::post('/comments/{comment}/reply', [CommentController::class, 'reply']);
            Route::put('/comments/{comment}', [CommentController::class, 'update']);
            Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);
            Route::post('/comments/{comment}/like', [CommentController::class, 'like']);
            Route::post('/comments/{comment}/pin', [CommentController::class, 'pin']);
            Route::post('/comments/{comment}/report', [CommentController::class, 'report']);

            Route::post('/reactions', [ReactionController::class, 'store']);
            Route::delete('/reactions', [ReactionController::class, 'destroy']);
        });

        Route::get('/reactions', [ReactionController::class, 'show']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/follow', [FollowController::class, 'store']);
            Route::delete('/follow/{targetType}/{targetId}', [FollowController::class, 'destroy']);
        });

        Route::get('/followers', [FollowController::class, 'followers']);
        Route::get('/following', [FollowController::class, 'following']);
        Route::get('/follow/status', [FollowController::class, 'status']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/favorites', [FavoriteController::class, 'store']);
            Route::delete('/favorites/{targetType}/{targetId}', [FavoriteController::class, 'destroy']);
        });

        Route::get('/favorites', [FavoriteController::class, 'index']);
        Route::get('/favorites/status', [FavoriteController::class, 'status']);
    });

    Route::middleware(['auth:sanctum', 'user.approved', 'module.maintenance:chat'])->group(function () {
        Route::get('/live/{match}/chat', [MatchChatController::class, 'index']);
        Route::get('/live/{match}/chat/read', [MatchChatController::class, 'readStatus']);

        Route::middleware(['activity.not_locked', 'throttle:chat'])->group(function () {
            Route::post('/live/{match}/chat', [MatchChatController::class, 'store']);
            Route::post('/live/{match}/chat/announcement', [MatchChatController::class, 'announcement']);
            Route::post('/live/{match}/chat/read', [MatchChatController::class, 'read']);
            Route::post('/live/{match}/chat/mute', [MatchChatController::class, 'mute']);
            Route::delete('/live/{match}/chat/mute', [MatchChatController::class, 'unmute']);
            Route::post('/chat/messages/{message}/report', [MatchChatController::class, 'report']);
            Route::put('/chat/messages/{message}', [MatchChatController::class, 'update']);
            Route::delete('/chat/messages/{message}', [MatchChatController::class, 'destroy']);
            Route::post('/chat/messages/{message}/pin', [MatchChatController::class, 'pin']);
        });
    });

    Route::middleware(['auth:sanctum', 'user.approved', 'module.maintenance:reviews'])->group(function () {
        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/players/{player}/reviews/{match}', [PlayerReviewController::class, 'store']);
            Route::put('/reviews/player/{review}', [PlayerReviewController::class, 'update']);
            Route::delete('/reviews/player/{review}', [PlayerReviewController::class, 'destroy']);

            Route::post('/stadiums/{stadium}/reviews/{booking}', [StadiumReviewController::class, 'store']);
            Route::put('/reviews/stadium/{review}', [StadiumReviewController::class, 'update']);
            Route::delete('/reviews/stadium/{review}', [StadiumReviewController::class, 'destroy']);
        });
    });
});

Route::get('/stadiums', [StadiumController::class, 'index']);
Route::get('/terrains/public', [StadiumController::class, 'publicTerrains']);

Route::get('/leaderboard', [LeaderboardController::class, 'index']);
Route::get('/leaderboard/players', [PlayerLeaderboardController::class, 'index']);
Route::get('/registered-teams', [\App\Http\Controllers\Public\PublicRegisteredTeamsController::class, 'index']);

Route::get('/terrains/{terrainId}/slots', [BookingController::class, 'getTerrainSlots']);

Route::get('/facilities', [FacilityController::class, 'index']);

// Cities (public)
Route::get('/cities', [CityController::class, 'index']);
Route::get('/cities/select', [CityController::class, 'listForSelect']);
Route::get('/cities/{city}', [CityController::class, 'show']);

Route::post('/webhooks/payments/sandbox', [SandboxPaymentWebhookController::class, 'handle'])->middleware('throttle:60,1');

Route::get('/settings/public', [SettingsController::class, 'publicSettings']);

// Public match invitation routes (accessible directly via /api/match-invitations/{token})
Route::get('/match-invitations/{token}', [\App\Http\Controllers\Public\MatchInvitationController::class, 'show']);
Route::post('/match-invitations/{token}/apply-guest', [\App\Http\Controllers\Public\MatchInvitationController::class, 'applyGuest'])->middleware('throttle:match');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/match-invitations/{token}/apply-team', [\App\Http\Controllers\Public\MatchInvitationController::class, 'applyTeam']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/me/subscription', [MySubscriptionController::class, 'show']);
    Route::post('/subscriptions/checkout', [CheckoutController::class, 'store'])->middleware('throttle:10,1');

    Route::middleware('activity.not_locked')->group(function () {
        Route::put('/me', [AuthController::class, 'updateProfile']);
        Route::post('/me/avatar', [AuthController::class, 'uploadAvatar'])->middleware('throttle:upload');
        Route::delete('/me/avatar', [AuthController::class, 'removeAvatar']);
        Route::post('/me/avatar-preset', [AuthController::class, 'applyAvatarPreset'])->middleware('throttle:upload');
        Route::put('/me/avatar-color', [AuthController::class, 'updateAvatarColor']);
    });
});

Route::middleware(['auth:sanctum', 'user.approved'])->group(function () {
    Route::get('/presets', [PublicPresetController::class, 'index']);
});

Route::middleware(['auth:sanctum', 'throttle:device'])->prefix('devices')->group(function () {
    Route::get('/', [DeviceController::class, 'index']);
    Route::post('/', [DeviceController::class, 'store']);
    Route::delete('/', [DeviceController::class, 'destroyByToken']);
    Route::delete('/{device}', [DeviceController::class, 'destroy']);
});

Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/recovery/apply', [AccountController::class, 'applyRecovery'])->middleware('throttle:password');

    // Manager onboarding wizard (accessible immediately after registration)
    Route::prefix('manager/onboarding')->group(function () {
        Route::get('/status', [OnboardingController::class, 'status']);
        Route::post('/team', [OnboardingController::class, 'updateTeam']);
        Route::post('/schedule', [OnboardingController::class, 'saveSchedule']);
        Route::post('/tournament-agreement', [OnboardingController::class, 'saveTournamentAgreement']);
        Route::post('/players', [OnboardingController::class, 'savePlayers']);
        Route::post('/complete', [OnboardingController::class, 'complete']);
    });
});

// Web push subscriptions — available to any authenticated user, any role.
Route::middleware(['auth:sanctum', 'throttle:device'])->prefix('push-subscriptions')->group(function () {
    Route::get('/', [PushSubscriptionController::class, 'index']);
    Route::post('/', [PushSubscriptionController::class, 'store']);
    Route::post('/test', [PushSubscriptionController::class, 'test']);
    Route::delete('/', [PushSubscriptionController::class, 'destroyByEndpoint']);
    Route::delete('/{id}', [PushSubscriptionController::class, 'destroy']);
});

Route::middleware(['auth:sanctum', 'user.approved'])->group(function () {
    Route::middleware('module.maintenance:notifications')->prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('/unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('/preferences', [NotificationController::class, 'preferences']);
        Route::get('/v1', [NotificationController::class, 'indexV1']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::match(['put', 'patch'], '/{id}/read', [NotificationController::class, 'markAsRead']);
            Route::match(['put', 'post'], '/read-all', [NotificationController::class, 'markAllAsRead']);
            Route::match(['put', 'post'], '/mark-all-read', [NotificationController::class, 'markAllAsRead']);
            Route::put('/{id}/pin', [NotificationController::class, 'togglePin']);
            Route::put('/{id}/important', [NotificationController::class, 'toggleImportant']);
            Route::delete('/{id}', [NotificationController::class, 'destroy']);
            Route::put('/preferences', [NotificationController::class, 'updatePreferences']);
        });
    });

    Route::prefix('admin')->middleware(['admin', 'throttle:admin', 'admin.audit'])->group(function () {
        Route::get('/audit-logs', [\App\Http\Controllers\Admin\AuditLogController::class, 'index']);
        Route::get('/achievements', [AdminAchievementController::class, 'index']);
        Route::post('/achievements', [AdminAchievementController::class, 'store']);
        Route::post('/achievements/{achievement}', [AdminAchievementController::class, 'update']);
        Route::delete('/achievements/{achievement}', [AdminAchievementController::class, 'destroy']);
        Route::get('/permissions', [SubAdminController::class, 'permissions']);
        Route::apiResource('sub-admins', SubAdminController::class)->except('create', 'edit');
        Route::put('/sub-admins/{id}/permissions', [SubAdminController::class, 'updatePermissions']);
        Route::put('/sub-admins/{id}/status', [SubAdminController::class, 'updateStatus']);
    });

    Route::prefix('admin')->middleware(['admin.access', 'throttle:admin', 'admin.audit'])->group(function () {
        Route::get('/stats', [ManagerApprovalController::class, 'stats']);

        Route::middleware('permission:users.view')->group(function () {
            Route::get('/managers', [ManagerApprovalController::class, 'index']);
            Route::get('/managers/{id}', [ManagerApprovalController::class, 'show']);
            Route::get('/terrain-owners', [ManagerApprovalController::class, 'terrainOwners']);
            Route::get('/terrain-owners/{id}', [ManagerApprovalController::class, 'showTerrainOwner']);
            Route::get('/players', [PlayerApprovalController::class, 'index']);
            Route::get('/players/{id}', [PlayerApprovalController::class, 'show']);
            Route::get('/committees', [CommitteeApprovalController::class, 'index']);
            Route::get('/committees/{id}', [CommitteeApprovalController::class, 'show']);
            Route::get('/teams', [AdminTeamController::class, 'index']);
            Route::get('/accounts/{id}/recoveries', [AccountController::class, 'recoveries']);
        });

        Route::middleware('permission:users.manage')->group(function () {
            Route::put('/accounts/{id}/lock-activity', [AccountController::class, 'lockActivity']);
            Route::put('/accounts/{id}/unlock-activity', [AccountController::class, 'unlockActivity']);

            Route::post('/managers/bulk', [ManagerApprovalController::class, 'bulk']);
            Route::put('/managers/{id}/approve', [ManagerApprovalController::class, 'approve']);
            Route::put('/managers/{id}/reject', [ManagerApprovalController::class, 'reject']);
            Route::put('/managers/{id}/block', [ManagerApprovalController::class, 'block']);
            Route::put('/managers/{id}/unblock', [ManagerApprovalController::class, 'unblock']);

            Route::post('/terrain-owners/bulk', [ManagerApprovalController::class, 'bulkTerrainOwners']);
            Route::put('/terrain-owners/{id}/approve', [ManagerApprovalController::class, 'approveTerrainOwner']);
            Route::put('/terrain-owners/{id}/reject', [ManagerApprovalController::class, 'rejectTerrainOwner']);
            Route::put('/terrain-owners/{id}/block', [ManagerApprovalController::class, 'blockTerrainOwner']);
            Route::put('/terrain-owners/{id}/unblock', [ManagerApprovalController::class, 'unblockTerrainOwner']);

            Route::post('/players/bulk', [PlayerApprovalController::class, 'bulk']);
            Route::put('/players/{id}/approve', [PlayerApprovalController::class, 'approve']);
            Route::put('/players/{id}/reject', [PlayerApprovalController::class, 'reject']);
            Route::put('/players/{id}/block', [PlayerApprovalController::class, 'block']);
            Route::put('/players/{id}/unblock', [PlayerApprovalController::class, 'unblock']);

            Route::post('/committees/bulk', [CommitteeApprovalController::class, 'bulk']);
            Route::put('/committees/{id}/approve', [CommitteeApprovalController::class, 'approve']);
            Route::put('/committees/{id}/reject', [CommitteeApprovalController::class, 'reject']);
            Route::put('/committees/{id}/block', [CommitteeApprovalController::class, 'block']);
            Route::put('/committees/{id}/unblock', [CommitteeApprovalController::class, 'unblock']);

            Route::delete('/teams/{id}', [AdminTeamController::class, 'destroy']);
            Route::post('/teams/bulk-delete', [AdminTeamController::class, 'bulkDelete']);
        });

        Route::middleware('permission:users.accounts')->group(function () {
            Route::delete('/accounts/bulk', [AccountController::class, 'bulkDelete']);
            Route::delete('/accounts/{id}', [AccountController::class, 'delete']);
            Route::post('/accounts/{id}/recovery', [AccountController::class, 'generateRecovery']);
        });

        Route::middleware('permission:analytics.view')->group(function () {
            Route::get('/analytics/platform', [AnalyticsController::class, 'platform']);
        });

        Route::middleware('permission:activity.view')->group(function () {
            Route::get('/activities', [ActivityLogController::class, 'index']);
        });

        Route::middleware('permission:settings.view')->group(function () {
            Route::get('/settings', [SettingsController::class, 'index']);
            Route::get('/maintenance-modules', [SettingsController::class, 'maintenanceIndex']);
            Route::get('/page-maintenance', [SettingsController::class, 'pageMaintenanceIndex']);
        });

        Route::middleware('permission:settings.manage')->group(function () {
            Route::put('/settings', [SettingsController::class, 'update']);
            Route::put('/maintenance-modules/{module}', [SettingsController::class, 'maintenanceUpdate']);
            Route::delete('/maintenance-modules/{module}', [SettingsController::class, 'maintenanceDestroy']);
            Route::put('/page-maintenance', [SettingsController::class, 'pageMaintenanceUpdate']);
            Route::delete('/page-maintenance', [SettingsController::class, 'pageMaintenanceDestroy']);

            Route::get('/presets', [PresetController::class, 'index']);
            Route::post('/presets', [PresetController::class, 'store']);
            Route::post('/presets/bulk', [PresetController::class, 'storeBulk']);
            Route::put('/presets/{id}', [PresetController::class, 'update']);
            Route::patch('/presets/{id}/toggle-active', [PresetController::class, 'toggleActive']);
            Route::delete('/presets/{id}', [PresetController::class, 'destroy']);
        });

        Route::middleware('permission:messages.view')->group(function () {
            Route::get('/contact-messages', [ContactMessageController::class, 'index']);
            Route::get('/contact-messages/{message}', [ContactMessageController::class, 'show']);
        });

        Route::middleware('permission:messages.manage')->group(function () {
            Route::put('/contact-messages/{message}/status', [ContactMessageController::class, 'updateStatus']);
            Route::delete('/contact-messages/{message}', [ContactMessageController::class, 'destroy']);
        });

        Route::middleware('permission:users.view')->group(function () {
            Route::get('/player-team-requests', [AdminPlayerTeamRequestController::class, 'index']);
            Route::get('/player-team-requests/{id}', [AdminPlayerTeamRequestController::class, 'show']);
        });

        Route::middleware('permission:users.manage')->group(function () {
            Route::put('/player-team-requests/{id}/approve', [AdminPlayerTeamRequestController::class, 'approve']);
            Route::put('/player-team-requests/{id}/reject', [AdminPlayerTeamRequestController::class, 'reject']);

            Route::get('/player-profile-requests', [AdminPlayerProfileRequestController::class, 'index']);
            Route::put('/player-profile-requests/{id}/approve', [AdminPlayerProfileRequestController::class, 'approve']);
            Route::put('/player-profile-requests/{id}/reject', [AdminPlayerProfileRequestController::class, 'reject']);

            Route::get('/fan-questions', [AdminFanQuestionController::class, 'index']);
            Route::put('/fan-questions/{id}/approve', [AdminFanQuestionController::class, 'approve']);
            Route::put('/fan-questions/{id}/reject', [AdminFanQuestionController::class, 'reject']);
        });

        Route::middleware('permission:moderation.view')->group(function () {
            Route::get('/moderation/reports', [ModerationController::class, 'reports']);
            Route::get('/moderation/hidden', [ModerationController::class, 'hidden']);
        });

        Route::middleware('permission:moderation.manage')->group(function () {
            Route::put('/moderation/reports/{report}', [ModerationController::class, 'resolve']);
            Route::post('/moderation/hide/{targetType}/{targetId}', [ModerationController::class, 'hide']);
            Route::post('/moderation/unhide/{targetType}/{targetId}', [ModerationController::class, 'unhide']);
            Route::put('/moderation/users/{user}/block', [ModerationController::class, 'block']);
            Route::put('/moderation/users/{user}/unblock', [ModerationController::class, 'unblock']);
        });

        Route::middleware('permission:ads.view')->group(function () {
            Route::get('/advertisers', [\App\Http\Controllers\Admin\AdvertiserController::class, 'index']);
            Route::get('/advertisers/{advertiser}', [\App\Http\Controllers\Admin\AdvertiserController::class, 'show'])->whereNumber('advertiser');
            Route::get('/ad-placements', [\App\Http\Controllers\Admin\AdPlacementController::class, 'index']);
            Route::get('/campaigns', [\App\Http\Controllers\Admin\AdCampaignController::class, 'index']);
            Route::get('/campaigns/{campaign}', [\App\Http\Controllers\Admin\AdCampaignController::class, 'show'])->whereNumber('campaign');
            Route::get('/campaigns/{campaign}/report', [\App\Http\Controllers\Admin\AdReportController::class, 'show'])->whereNumber('campaign');
            Route::get('/campaigns/{campaign}/report/export', [\App\Http\Controllers\Admin\AdReportController::class, 'export'])->whereNumber('campaign');
            Route::get('/sponsorships', [\App\Http\Controllers\Admin\SponsorshipController::class, 'index']);
            Route::get('/sponsorships/tournaments', [\App\Http\Controllers\Admin\SponsorshipController::class, 'tournaments']);
        });

        Route::middleware('permission:ads.manage')->group(function () {
            Route::post('/advertisers', [\App\Http\Controllers\Admin\AdvertiserController::class, 'store']);
            // POST with _method=PUT too, so a logo can be sent as multipart.
            Route::match(['put', 'post'], '/advertisers/{advertiser}', [\App\Http\Controllers\Admin\AdvertiserController::class, 'update'])->whereNumber('advertiser');
            Route::post('/advertisers/{advertiser}/archive', [\App\Http\Controllers\Admin\AdvertiserController::class, 'archive'])->whereNumber('advertiser');
            Route::post('/advertisers/{advertiser}/restore', [\App\Http\Controllers\Admin\AdvertiserController::class, 'restore'])->whereNumber('advertiser');
            Route::put('/ad-placements/{placement}', [\App\Http\Controllers\Admin\AdPlacementController::class, 'update'])->whereNumber('placement');
            Route::post('/campaigns', [\App\Http\Controllers\Admin\AdCampaignController::class, 'store']);
            Route::match(['put', 'post'], '/campaigns/{campaign}', [\App\Http\Controllers\Admin\AdCampaignController::class, 'update'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/submit', [\App\Http\Controllers\Admin\AdCampaignController::class, 'submit'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/pause', [\App\Http\Controllers\Admin\AdCampaignController::class, 'pause'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/resume', [\App\Http\Controllers\Admin\AdCampaignController::class, 'resume'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/end', [\App\Http\Controllers\Admin\AdCampaignController::class, 'end'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/cancel', [\App\Http\Controllers\Admin\AdCampaignController::class, 'cancel'])->whereNumber('campaign');
            Route::post('/sponsorships', [\App\Http\Controllers\Admin\SponsorshipController::class, 'store']);
            Route::match(['put', 'post'], '/sponsorships/{sponsorship}', [\App\Http\Controllers\Admin\SponsorshipController::class, 'update'])->whereNumber('sponsorship');
            Route::post('/sponsorships/{sponsorship}/cancel', [\App\Http\Controllers\Admin\SponsorshipController::class, 'cancel'])->whereNumber('sponsorship');
        });

        // Approving a campaign is a separate right from preparing it.
        Route::middleware('permission:ads.review')->group(function () {
            Route::post('/campaigns/{campaign}/approve', [\App\Http\Controllers\Admin\AdCampaignController::class, 'approve'])->whereNumber('campaign');
            Route::post('/campaigns/{campaign}/reject', [\App\Http\Controllers\Admin\AdCampaignController::class, 'reject'])->whereNumber('campaign');
        });

        Route::middleware('permission:commissions.view')->group(function () {
            Route::get('/commission-rules', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'index']);
            Route::get('/commission-rules/simulate', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'simulate']);
            Route::get('/commission-rules/{rule}/projection', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'projection'])->whereNumber('rule');
        });

        Route::middleware('permission:commissions.manage')->group(function () {
            Route::post('/commission-rules', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'store']);
            Route::match(['put', 'post'], '/commission-rules/{rule}', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'update'])->whereNumber('rule');
            Route::post('/commission-rules/{rule}/activate', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'activate'])->whereNumber('rule');
            Route::post('/commission-rules/{rule}/deactivate', [\App\Http\Controllers\Admin\CommissionRuleController::class, 'deactivate'])->whereNumber('rule');
        });

        Route::middleware('permission:finance.view')->group(function () {
            Route::get('/finance/summary', [\App\Http\Controllers\Admin\FinanceController::class, 'summary']);
            Route::get('/finance/agreements', [\App\Http\Controllers\Admin\FinanceController::class, 'agreements']);
        });

        Route::middleware('permission:finance.export')->get('/finance/agreements/export', [\App\Http\Controllers\Admin\FinanceController::class, 'export']);

        Route::middleware('permission:facilities.view')->group(function () {
            Route::get('/facilities', [FacilityController::class, 'index']);
            Route::get('/facilities/{facility}', [FacilityController::class, 'show']);
        });

        Route::middleware('permission:facilities.manage')->group(function () {
            Route::post('/facilities', [FacilityController::class, 'store']);
            Route::put('/facilities/{facility}', [FacilityController::class, 'update']);
            Route::delete('/facilities/{facility}', [FacilityController::class, 'destroy']);
        });

        Route::middleware('permission:cities.view')->group(function () {
            Route::get('/cities', [AdminCityController::class, 'index']);
            Route::get('/cities/{id}', [AdminCityController::class, 'show']);
        });

        Route::middleware('permission:cities.manage')->group(function () {
            Route::post('/cities', [AdminCityController::class, 'store']);
            Route::put('/cities/{id}', [AdminCityController::class, 'update']);
            Route::patch('/cities/{id}/toggle-active', [AdminCityController::class, 'toggleActive']);
            Route::delete('/cities/{id}', [AdminCityController::class, 'destroy']);
        });

        Route::middleware('permission:plans.view')->group(function () {
            Route::get('/plans', [PlanController::class, 'index']);
            Route::get('/plans/{plan}', [PlanController::class, 'show']);
        });

        Route::middleware('permission:plans.manage')->group(function () {
            Route::post('/plans', [PlanController::class, 'store']);
            Route::put('/plans/{plan}', [PlanController::class, 'update']);
            Route::patch('/plans/{plan}/status', [PlanController::class, 'updateStatus']);
            Route::put('/plans/{plan}/features', [PlanController::class, 'syncFeatures']);
            Route::put('/plans/{plan}/discount', [PlanController::class, 'updateDiscount']);
            Route::post('/plans/reorder', [PlanController::class, 'reorder']);
            Route::delete('/plans/{plan}', [PlanController::class, 'destroy']);

            Route::post('/features', [FeatureController::class, 'store']);
            Route::put('/features/{feature}', [FeatureController::class, 'update']);
            Route::delete('/features/{feature}', [FeatureController::class, 'destroy']);

            Route::get('/users/{id}/subscription', [UserSubscriptionController::class, 'show']);
            Route::put('/users/{id}/subscription', [UserSubscriptionController::class, 'update']);
            Route::delete('/users/{id}/subscription', [UserSubscriptionController::class, 'destroy']);
        });
    });

    Route::middleware(['committee.approved', 'module.maintenance:tournaments'])->prefix('committee')->group(function () {
        Route::get('/teams', [CommitteeTeamController::class, 'index']);
        Route::get('/invitations', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'outgoing']);

        Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
            Route::post('/invitations/favorites/teams/{teamId}', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'favorite']);
            Route::delete('/invitations/favorites/teams/{teamId}', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'favorite']);
        });
        Route::get('/tournaments', [TournamentController::class, 'index']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/tournaments', [TournamentController::class, 'store']);
        });

        Route::get('/referees', [CommitteeRefereeController::class, 'index']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/referees', [CommitteeRefereeController::class, 'store']);
        });

        Route::get('/teams/{team}/players', [CommitteeTeamPlayerController::class, 'index']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/teams/{team}/players', [CommitteeTeamPlayerController::class, 'store']);
        });

        Route::scopeBindings()->prefix('tournaments/{tournament}')->group(function () {
            Route::get('/', [TournamentController::class, 'show']);
            Route::get('/progress', [TournamentController::class, 'progress']);

            // Smart Invitation Center: organizer invites teams (TournamentPolicy::manage)
            Route::get('/invitations/discover', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'discover'])->middleware('throttle:60,1');
            Route::get('/invitations', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
                Route::post('/invitations', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'send']);
                Route::post('/invitations/{invitation}/cancel', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'cancel']);
                Route::post('/invitations/{invitation}/remind', [\App\Http\Controllers\Committee\TournamentInvitationController::class, 'remind']);
            });

            Route::post('/reservation-mode', [TournamentController::class, 'setReservationMode']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::put('/', [TournamentController::class, 'update']);
                Route::delete('/', [TournamentController::class, 'destroy']);
                Route::post('/open-registration', [TournamentController::class, 'openRegistration']);
                Route::post('/close-registration', [TournamentController::class, 'closeRegistration']);
                Route::post('/start', [TournamentController::class, 'startTournament']);
                Route::post('/cancel', [TournamentController::class, 'cancel']);
                Route::post('/branding', [TournamentBrandingController::class, 'update']);
                Route::post('/hide', [TournamentController::class, 'hide']);
                Route::post('/unhide', [TournamentController::class, 'unhide']);
            });

            Route::get('/registrations', [TournamentTeamController::class, 'registrations']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/teams/{teamId}/approve', [TournamentTeamController::class, 'approve']);
                Route::post('/teams/{teamId}/reject', [TournamentTeamController::class, 'reject']);
                Route::post('/teams/{teamId}/payment', [TournamentTeamController::class, 'markPaid']);
                Route::post('/teams/{teamId}/payment/unmark', [TournamentTeamController::class, 'unmarkPaid']);
            });

            Route::get('/teams', [TournamentTeamController::class, 'index']);
            Route::get('/teams/{team}/squad', [TournamentSquadController::class, 'index']);
            Route::get('/teams/{teamId}/discipline-preview', [TournamentTeamDisciplineController::class, 'preview']);
            Route::get('/unplayed-fixtures', [TournamentTeamDisciplineController::class, 'unplayedFixtures']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/teams/{teamId}/withdraw', [TournamentTeamDisciplineController::class, 'withdraw']);
                Route::post('/teams/{teamId}/disqualify', [TournamentTeamDisciplineController::class, 'disqualify']);
                Route::post('/teams/{teamId}/reverse-discipline', [TournamentTeamDisciplineController::class, 'reverse']);
                Route::post('/teams/{teamId}/apply-all-default-results', [TournamentTeamDisciplineController::class, 'applyAllDefaultResults']);
                Route::post('/fixtures/{fixture}/apply-default-result', [TournamentTeamDisciplineController::class, 'applyDefaultResult']);
                Route::post('/fixtures/{fixture}/reassign-freed-slot', [TournamentTeamDisciplineController::class, 'reassignFreedSlot']);
                Route::post('/teams', [TournamentTeamController::class, 'store']);
                Route::post('/teams/free', [TournamentTeamController::class, 'storeFree']);
                Route::post('/teams/free/bulk', [TournamentTeamController::class, 'storeBulkFree']);
                Route::put('/teams/group', [TournamentTeamController::class, 'assignGroup']);
                Route::delete('/teams/{teamId}', [TournamentTeamController::class, 'destroy']);
                Route::put('/teams/{team}', [TournamentTeamController::class, 'updateFree']);
                Route::put('/teams/{team}/squad/{playerId}', [TournamentSquadController::class, 'toggle']);
                Route::post('/teams/{team}/squad', [TournamentSquadController::class, 'store']);
                Route::post('/teams/{team}/squad/bulk', [TournamentSquadController::class, 'storeBulk']);
                Route::patch('/teams/{team}/squad/{playerId}', [TournamentSquadController::class, 'updatePlayer']);
                Route::post('/teams/{team}/squad/{playerId}', [TournamentSquadController::class, 'updatePlayer']);
                Route::delete('/teams/{team}/squad/{playerId}', [TournamentSquadController::class, 'destroyPlayer']);
                Route::post('/teams/{team}/squad/{playerId}/review', [TournamentSquadController::class, 'markReviewed']);
            });

            Route::get('/stadiums', [TournamentStadiumController::class, 'index']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/stadiums', [TournamentStadiumController::class, 'store']);
            });

            Route::get('/draw', [TournamentDrawController::class, 'show']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/draw', [TournamentDrawController::class, 'store']);
                Route::put('/draw/team', [TournamentDrawController::class, 'assign']);
                Route::put('/draw/teams', [TournamentDrawController::class, 'save']);
                Route::delete('/draw', [TournamentDrawController::class, 'destroy']);
                Route::post('/draw/confirm', [TournamentDrawController::class, 'confirm']);
                Route::delete('/draw/confirm', [TournamentDrawController::class, 'unconfirm']);
                Route::match(['put', 'patch', 'post'], '/draw/groups/{groupId}', [TournamentDrawController::class, 'renameGroup'])->whereNumber('groupId');
            });

            Route::get('/fixtures', [TournamentFixtureController::class, 'index']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/fixtures', [TournamentFixtureController::class, 'store']);
                Route::post('/fixtures/layout', [TournamentFixtureController::class, 'storeLayout']);
                Route::post('/fixtures/preview', [TournamentFixtureController::class, 'preview']);
                Route::delete('/fixtures', [TournamentFixtureController::class, 'destroy']);
                Route::delete('/fixtures/knockout', [TournamentFixtureController::class, 'destroyKnockout']);
                Route::put('/fixtures/slots', [TournamentFixtureController::class, 'assignSlots']);
                Route::put('/fixtures/{fixture}', [TournamentFixtureController::class, 'reschedule']);
                Route::post('/fixtures/{fixture}/confirm-reservation', [TournamentFixtureController::class, 'confirmReservation']);
                Route::put('/fixtures/{fixture}/slot', [TournamentFixtureController::class, 'assignSlot']);
                Route::post('/fixtures/{fixture}/postpone', [TournamentFixtureController::class, 'postpone']);
                Route::post('/fixtures/{fixture}/cancel', [TournamentFixtureController::class, 'cancel']);
                Route::post('/fixtures/{fixture}/restore', [TournamentFixtureController::class, 'restore']);
            });

            Route::get('/fixtures/terrains', [TournamentFixtureController::class, 'terrains']);
            Route::get('/fixtures/knockout-qualified', [TournamentFixtureController::class, 'knockoutQualified']);
            Route::get('/match-rounds', [TournamentFixtureController::class, 'matchRounds']);
            Route::get('/live', [TournamentFixtureController::class, 'live']);

            Route::get('/league/suggestions', [TournamentLeagueController::class, 'suggestions']);
            Route::get('/league/capacity-check', [TournamentLeagueController::class, 'capacityCheck']);
            Route::get('/league/unused-slot-pool', [TournamentLeagueController::class, 'unusedSlotPool']);
            Route::get('/league/released-occurrences', [TournamentLeagueController::class, 'releasedOccurrences']);
            Route::get('/league/fixtures/{fixture}/postpone-suggestions', [TournamentLeagueController::class, 'postponementSuggestions']);
            Route::get('/league/fixtures/{fixture}/eligible-opponents', [TournamentLeagueController::class, 'eligibleOpponents']);
            Route::get('/league/fixtures/{fixture}/swap-schedule-candidates', [TournamentLeagueController::class, 'swapScheduleCandidates']);
            Route::get('/league/fixtures/{fixture}/eligible-teams', [TournamentLeagueController::class, 'eligibleTeamsForSide']);
            Route::get('/league/fixtures/{fixture}/host-slot-suggestions', [TournamentLeagueController::class, 'hostSlotSuggestions']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/league/assign', [TournamentLeagueController::class, 'assign']);
                Route::post('/league/unassign', [TournamentLeagueController::class, 'unassign']);
                Route::post('/league/unused-slot-pool/dismiss', [TournamentLeagueController::class, 'dismissSlot']);
                Route::post('/league/auto-schedule', [TournamentLeagueController::class, 'autoSchedule']);
                Route::put('/league/fixtures/{fixture}/change-opponent', [TournamentLeagueController::class, 'changeOpponent']);
                Route::post('/league/fixtures/{fixture}/postpone', [TournamentLeagueController::class, 'postpone']);
                Route::post('/league/fixtures/{fixture}/reschedule-suggestion', [TournamentLeagueController::class, 'rescheduleWithSuggestion']);
                Route::post('/league/fixtures/{fixture}/move-to-own-slot', [TournamentLeagueController::class, 'moveToOwnSlot']);
                Route::post('/league/fixtures/{fixture}/quick-assign', [TournamentLeagueController::class, 'quickAssign']);
                Route::post('/league/fixtures/{fixture}/advance-match', [TournamentLeagueController::class, 'advanceMatch']);
                Route::post('/league/occurrences/{occurrence}/release', [TournamentLeagueController::class, 'releaseOccurrence']);
                Route::post('/league/occurrences/{occurrence}/reclaim', [TournamentLeagueController::class, 'reclaimOccurrence']);
                Route::post('/league/fixtures/{fixture}/swap-schedule', [TournamentLeagueController::class, 'swapSchedule']);
                Route::post('/league/fixtures/{fixture}/replace-with-pending', [TournamentLeagueController::class, 'replaceWithPending']);
                Route::put('/league/fixtures/{fixture}/change-side', [TournamentLeagueController::class, 'changeSide']);
                Route::put('/league/fixtures/{fixture}/swap-roles', [TournamentLeagueController::class, 'swapRoles']);
                Route::post('/league/fixtures/{fixture}/undo-change', [TournamentLeagueController::class, 'undoChange']);
            });

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/fixtures/{fixture}/start', [TournamentResultController::class, 'start']);
                Route::post('/fixtures/{fixture}/start-second-half', [TournamentResultController::class, 'startSecondHalf']);
                Route::post('/fixtures/{fixture}/clock', [TournamentResultController::class, 'clock']);
                Route::post('/fixtures/{fixture}/result', [TournamentResultController::class, 'store']);
                Route::put('/fixtures/{fixture}/result', [TournamentResultController::class, 'update']);
                Route::delete('/fixtures/{fixture}/result', [TournamentResultController::class, 'destroy']);

                // Delegated match entry via secret link
                Route::post('/fixtures/{fixture}/delegated-link', [DelegatedMatchLinkController::class, 'generate']);
                Route::put('/fixtures/{fixture}/delegated-link/mode', [DelegatedMatchLinkController::class, 'updateMode']);
                Route::delete('/fixtures/{fixture}/delegated-link', [DelegatedMatchLinkController::class, 'revoke']);
                Route::post('/fixtures/{fixture}/delegated-submission/approve', [DelegatedMatchLinkController::class, 'approve']);
                Route::post('/fixtures/{fixture}/delegated-submission/reject', [DelegatedMatchLinkController::class, 'reject']);
            });

            Route::get('/fixtures/{fixture}/result', [TournamentResultController::class, 'show']);
            Route::get('/fixtures/{fixture}/delegated-submission', [DelegatedMatchLinkController::class, 'showSubmission']);
            Route::get('/delegated-submissions/pending', [DelegatedMatchLinkController::class, 'pendingSubmissions']);
            Route::get('/fixtures/{fixture}/public-link', [DelegatedMatchLinkController::class, 'publicLink']);

            // Player Presence Confirmation (تأكيد حضور اللاعبين)
            Route::get('/fixtures/{fixture}/lineups', [TournamentFixtureLineupController::class, 'index']);
            Route::middleware('activity.not_locked')->post('/fixtures/{fixture}/lineups/confirm', [TournamentFixtureLineupController::class, 'confirm']);

            Route::get('/fixtures/{fixture}/events', [TournamentMatchEventController::class, 'index']);

            Route::get('/fixtures/{fixture}/penalties', [TournamentPenaltyController::class, 'status']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/fixtures/{fixture}/events', [TournamentMatchEventController::class, 'store']);
                Route::put('/fixtures/{fixture}/events/{event}', [TournamentMatchEventController::class, 'update']);
                Route::delete('/fixtures/{fixture}/events/{event}', [TournamentMatchEventController::class, 'destroy']);
            });

            // Organizer player name correction on events (relaxed for organizer even on finished/approved matches)
            Route::put('/fixtures/{fixture}/events/{event}/correct-player', [TournamentMatchEventController::class, 'correctPlayer']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/fixtures/{fixture}/penalties/player', [TournamentPenaltyController::class, 'player']);
                Route::post('/fixtures/{fixture}/penalties/award', [TournamentPenaltyController::class, 'award']);
                Route::post('/fixtures/{fixture}/penalties/player/{penalty}/end', [TournamentPenaltyController::class, 'endPlayer']);
                Route::post('/fixtures/{fixture}/penalties/award/{award}/resolve', [TournamentPenaltyController::class, 'resolveAward']);
            });

            Route::get('/standings', [TournamentStandingController::class, 'index']);

            Route::get('/bracket', [TournamentBracketController::class, 'index']);
            Route::get('/bracket/validation', [TournamentBracketController::class, 'validation']);
            Route::get('/bracket/draw-teams', [TournamentBracketController::class, 'drawTeams']);
            Route::get('/bracket/draw-versions', [TournamentBracketController::class, 'drawVersions']);
            Route::get('/bracket/rounds/{round}/draw-data', [TournamentBracketController::class, 'roundDrawData']);
            Route::get('/bracket/rounds/{round}/auto-draw', [TournamentBracketController::class, 'roundAutoDraw']);
            Route::get('/disciplinary', [TournamentBracketController::class, 'disciplinary']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/bracket', [TournamentBracketController::class, 'store']);
                Route::post('/bracket/auto-draw-proposal', [TournamentBracketController::class, 'autoDrawProposal']);
                Route::post('/bracket/populate', [TournamentBracketController::class, 'populate']);
                Route::post('/bracket/confirm-draw', [TournamentBracketController::class, 'confirmDraw']);
                Route::post('/bracket/draw-rollback', [TournamentBracketController::class, 'drawRollback']);
                Route::post('/bracket/rounds/{round}/confirm-draw', [TournamentBracketController::class, 'confirmRoundDraw']);
                Route::post('/bracket/rounds/{round}/unlock-draw', [TournamentBracketController::class, 'unlockRoundDraw']);
                Route::put('/bracket/rules', [TournamentBracketController::class, 'updateKnockoutRules']);
                Route::post('/bracket/sync', [TournamentBracketController::class, 'sync']);
                Route::post('/bracket/ensure-third-place', [TournamentBracketController::class, 'ensureThirdPlace']);
                Route::post('/disciplinary/tournament-long', [TournamentBracketController::class, 'issueTournamentLongSuspension']);
                Route::delete('/disciplinary/tournament-long/{playerId}', [TournamentBracketController::class, 'liftTournamentLongSuspension']);
                Route::post('/disciplinary/lift-suspension', [TournamentBracketController::class, 'liftPlayerSuspension']);
                Route::delete('/disciplinary/pardoned/{playerId}', [TournamentBracketController::class, 'reinstateSuspension']);
                Route::post('/disciplinary/reset-yellows', [TournamentBracketController::class, 'resetYellowCards']);
            });

            Route::get('/statistics', [TournamentStatisticsController::class, 'index']);

            Route::get('/news', [TournamentNewsController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::post('/news', [TournamentNewsController::class, 'store']);
                Route::put('/news/{news}', [TournamentNewsController::class, 'update']);
                Route::delete('/news/{news}', [TournamentNewsController::class, 'destroy']);
            });

            Route::get('/gallery', [TournamentGalleryController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::post('/gallery', [TournamentGalleryController::class, 'store']);
                Route::put('/gallery/{image}', [TournamentGalleryController::class, 'update']);
                Route::delete('/gallery/{image}', [TournamentGalleryController::class, 'destroy']);
            });

            Route::get('/sponsors', [TournamentSponsorController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::post('/sponsors', [TournamentSponsorController::class, 'store']);
                Route::put('/sponsors/{sponsor}', [TournamentSponsorController::class, 'update']);
                Route::delete('/sponsors/{sponsor}', [TournamentSponsorController::class, 'destroy']);
            });

            Route::get('/partners', [TournamentPartnerController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::post('/partners', [TournamentPartnerController::class, 'store']);
                Route::put('/partners/{partner}', [TournamentPartnerController::class, 'update']);
                Route::delete('/partners/{partner}', [TournamentPartnerController::class, 'destroy']);
            });

            Route::get('/regulations', [TournamentRegulationsController::class, 'show']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/regulations', [TournamentRegulationsController::class, 'update']);
            });

            Route::get('/contact', [TournamentContactController::class, 'showContact']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/contact', [TournamentContactController::class, 'updateContact']);
            });

            Route::get('/messages', [TournamentContactController::class, 'messages']);
            Route::get('/messages/{message}', [TournamentContactController::class, 'showMessage']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/messages/{message}', [TournamentContactController::class, 'updateMessageStatus']);
                Route::delete('/messages/{message}', [TournamentContactController::class, 'destroyMessage']);
            });
        });
    });

    Route::middleware('manager.approved')->group(function () {
        Route::middleware('module.maintenance:matches')->group(function () {
            Route::get('/manager/my-match-requests', [MatchRequestController::class, 'index']);
            Route::get('/manager/received-challenges', [MatchRequestController::class, 'receivedChallenges']);

            Route::middleware(['activity.not_locked', 'throttle:match'])->group(function () {
                Route::post('/manager/match-requests', [MatchRequestController::class, 'store']);
                Route::post('/manager/challenges', [MatchRequestController::class, 'sendChallenge']);
                Route::put('/manager/challenges/{id}/respond', [MatchRequestController::class, 'respondToChallenge']);
                Route::delete('/manager/match-requests/{id}', [MatchRequestController::class, 'destroy']);
            });

            Route::get('/manager/match-feed', [MatchFeedController::class, 'index']);

            Route::middleware(['activity.not_locked', 'throttle:match'])->group(function () {
                Route::post('/manager/match-requests/{id}/accept', [MatchFeedController::class, 'accept']);
                Route::post('/manager/match-requests/{id}/start', [MatchRequestController::class, 'start']);
                Route::post('/manager/match-requests/{id}/cancel', [MatchRequestController::class, 'cancel']);
                Route::post('/manager/match-requests/{id}/reopen', [MatchRequestController::class, 'reopen']);
                Route::get('/manager/match-requests/{id}/proposals', [MatchRequestController::class, 'challengeProposals']);
                Route::post('/manager/match-requests/{id}/confirm-proposal/{proposalId}', [MatchRequestController::class, 'confirmProposal']);
                Route::post('/manager/match-invitations/{token}/apply-team', [\App\Http\Controllers\Public\MatchInvitationController::class, 'applyTeam']);
            });

            Route::get('/manager/matches/pending-scores', [MatchResultController::class, 'pendingScores']);
            Route::get('/manager/matches/pending-confirmations', [MatchResultController::class, 'pendingConfirmations']);

            Route::middleware(['activity.not_locked', 'throttle:match'])->group(function () {
                Route::post('/manager/matches/{id}/submit-score', [MatchResultController::class, 'submitScore']);
                Route::post('/manager/matches/{id}/confirm-score', [MatchResultController::class, 'confirmScore']);
                Route::post('/manager/matches/{id}/dispute-score', [MatchResultController::class, 'disputeScore']);
                Route::post('/manager/fixtures/{fixture}/dispute-result', [ManagerFixtureDisputeController::class, 'dispute']);
            });

            Route::get('/manager/matches/{matchId}/applicants', [PlayerRecruitController::class, 'applicants']);

            Route::get('/manager/match-requests/{matchRequestId}/lineup', [ManagerLineupController::class, 'index']);
            Route::get('/manager/match-requests/{matchRequestId}/lineup/roster', [ManagerLineupController::class, 'roster']);
            Route::get('/manager/match-requests/{id}/players', [MatchRequestController::class, 'players']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::put('/manager/match-requests/{matchRequestId}/lineup', [ManagerLineupController::class, 'update']);
                Route::put('/manager/match-requests/{matchRequestId}/lineup/captain', [ManagerLineupController::class, 'setCaptain']);
                Route::put('/manager/match-requests/{matchRequestId}/lineup/vice-captain', [ManagerLineupController::class, 'setViceCaptain']);
                Route::put('/manager/match-requests/{matchRequestId}/lineup/free-kick', [ManagerLineupController::class, 'setFreeKickTaker']);
                Route::put('/manager/match-requests/{matchRequestId}/lineup/penalty', [ManagerLineupController::class, 'setPenaltyTaker']);
                Route::put('/manager/match-requests/{matchRequestId}/lineup/corner', [ManagerLineupController::class, 'setCornerTaker']);
            });
        });

        Route::middleware('module.maintenance:teams')->group(function () {
            Route::get('/manager/teams', [ManagerTeamController::class, 'index']);
            Route::post('/manager/teams', [ManagerTeamController::class, 'store']);
            Route::post('/manager/teams/switch', [ManagerTeamController::class, 'switchTeam']);
            Route::get('/manager/teams/{id}', [PublicTeamController::class, 'show']);
            Route::get('/manager/teams/{id}/details', [ManagerTeamController::class, 'show']);
            Route::put('/manager/teams/{id}/details', [ManagerTeamController::class, 'update']);

            Route::get('/manager/team-profile', [TeamProfileController::class, 'show']);

            Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
                Route::put('/manager/team-profile', [TeamProfileController::class, 'update']);
                Route::post('/manager/team-profile/logo', [TeamProfileController::class, 'uploadLogo']);
                Route::post('/manager/team-profile/logo-preset', [TeamProfileController::class, 'applyLogoPreset']);
                Route::post('/manager/team-profile/photo', [TeamProfileController::class, 'uploadPhoto']);
                Route::delete('/manager/team-profile/photo', [TeamProfileController::class, 'deletePhoto']);
                Route::post('/manager/team-profile/cover', [TeamProfileController::class, 'uploadPhoto']);
                Route::delete('/manager/team-profile/cover', [TeamProfileController::class, 'deletePhoto']);
            });

            // Team formations (multi-formation CRUD)
            Route::get('/manager/team/formations', [TeamFormationController::class, 'index']);
            Route::get('/manager/team/formation-presets', [TeamFormationController::class, 'presets']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/manager/team/formations', [TeamFormationController::class, 'store']);
                Route::put('/manager/team/formations/{formation}', [TeamFormationController::class, 'update']);
                Route::delete('/manager/team/formations/{formation}', [TeamFormationController::class, 'destroy']);
                Route::post('/manager/team/formations/{formation}/activate', [TeamFormationController::class, 'activate']);
                Route::post('/manager/team/formation-presets', [TeamFormationController::class, 'storePreset']);
                Route::put('/manager/team/formation-presets/{preset}', [TeamFormationController::class, 'updatePreset']);
                Route::delete('/manager/team/formation-presets/{preset}', [TeamFormationController::class, 'destroyPreset']);
            });

            Route::get('/manager/team/formations/{formation}', [TeamFormationController::class, 'show']);

            Route::get('/manager/teams/{id}', [PublicTeamController::class, 'show']);
        });

        Route::middleware('module.maintenance:players')->group(function () {
            Route::get('/manager/players', [PlayerController::class, 'index']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/manager/players', [PlayerController::class, 'store']);
                Route::put('/manager/players/{id}', [PlayerController::class, 'update']);
                Route::delete('/manager/players/{id}', [PlayerController::class, 'destroy']);
                Route::post('/manager/players/{id}/photo', [PlayerController::class, 'uploadPhoto']);
            });

            // Team membership management
            Route::get('/manager/team-members', [TeamMembershipController::class, 'index']);
            Route::get('/manager/team-members/essential', [TeamMembershipController::class, 'essential']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/manager/team-members', [TeamMembershipController::class, 'addMember']);
                Route::delete('/manager/team-members/{id}', [TeamMembershipController::class, 'removeMember']);
                Route::put('/manager/team-members/{id}/essential', [TeamMembershipController::class, 'toggleEssential']);
                Route::put('/manager/team-members/{id}/position', [TeamMembershipController::class, 'changePosition']);
            });
        });

        Route::middleware(['auth:sanctum', 'user.approved', 'module.maintenance:bookings', 'throttle:booking'])->prefix('manager')->group(function () {
            Route::get('/bookings', [BookingController::class, 'getManagerBookings']);
            Route::get('/terrains/{terrainId}/my-reservations', [BookingController::class, 'myReservations']);

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/bookings/{bookingId}/request-cancel', [BookingController::class, 'requestCancel']);
                Route::post('/match-requests/from-booking/{bookingId}', [MatchRequestController::class, 'createFromBooking']);
                Route::post('/bookings/training', [BookingController::class, 'createTrainingBooking']);
                Route::post('/direct-bookings', [DirectBookingController::class, 'store']);
            });
        });

        Route::middleware('module.maintenance:recruitment')->group(function () {
            Route::get('/manager/recruitment/search', [PlayerRecruitController::class, 'search']);

        Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
            Route::post('/manager/recruitment/{playerId}/invite', [PlayerRecruitController::class, 'invite']);
            Route::put('/manager/recruitment/applications/{applicationId}/respond', [PlayerRecruitController::class, 'respond']);
        });

            // Smart Invitation Center: player call-ups
            Route::get('/manager/invitations/matches', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'matches']);
            Route::get('/manager/invitations/players/discover', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'discover'])->middleware('throttle:60,1');
            Route::get('/manager/invitations/players', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'outgoing']);
            Route::get('/manager/invitations/matches/{matchRequestId}', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'track']);

            Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
                Route::post('/manager/invitations/players', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'send']);
                Route::post('/manager/invitations/players/{id}/cancel', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'cancel']);
                Route::post('/manager/invitations/players/{id}/remind', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'remind']);
                Route::post('/manager/invitations/favorites/players/{playerId}', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'favorite']);
                Route::delete('/manager/invitations/favorites/players/{playerId}', [\App\Http\Controllers\Manager\PlayerInvitationController::class, 'favorite']);
            });
        });

        Route::middleware('module.maintenance:tournaments')->group(function () {
            Route::get('/manager/tournaments', [ManagerTournamentController::class, 'index']);
            Route::get('/manager/tournaments/{tournament}', [ManagerTournamentController::class, 'show'])->whereNumber('tournament');

            Route::middleware('activity.not_locked')->group(function () {
                Route::post('/manager/tournaments/{tournament}/register', [ManagerTournamentController::class, 'register']);
                Route::delete('/manager/tournaments/{tournament}/register', [ManagerTournamentController::class, 'cancel']);
                Route::put('/manager/tournaments/{tournament}/squad/{playerId}', [ManagerTournamentSquadController::class, 'toggle']);
            });

            Route::get('/manager/tournaments/{tournament}/squad', [ManagerTournamentSquadController::class, 'index']);

            // Smart Invitation Center: tournament invitations received by the manager (interest only)
            Route::get('/manager/tournament-invitations', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'index']);
            Route::get('/manager/tournament-invitations/{id}', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'show']);
            Route::get('/manager/invitation-preferences', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'preferences']);

            Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
                Route::post('/manager/tournament-invitations/{id}/accept', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'accept']);
                Route::post('/manager/tournament-invitations/{id}/decline', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'decline']);
                Route::put('/manager/invitation-preferences', [\App\Http\Controllers\Manager\TournamentInvitationController::class, 'preferences']);
            });
        });
    });

    Route::middleware(['player.approved', 'module.maintenance:players'])->prefix('player')->group(function () {
        Route::get('/profile', [PlayerProfileController::class, 'profile']);
        Route::get('/match-feed', [PlayerProfileController::class, 'matchFeed']);
        Route::get('/matches/{matchId}', [PlayerProfileController::class, 'matchDetail']);
        Route::get('/applications', [PlayerProfileController::class, 'applications']);
        Route::get('/invitations', [\App\Http\Controllers\Player\PlayerInvitationController::class, 'index']);
        Route::get('/invitations/{id}', [\App\Http\Controllers\Player\PlayerInvitationController::class, 'show']);
        Route::get('/matches', [PlayerProfileController::class, 'matches']);
        Route::get('/stats', [PlayerProfileController::class, 'stats']);
        Route::get('/overview', [PlayerProfileController::class, 'overview']);
        Route::get('/my-team', [TeamMembershipController::class, 'myTeam']);

        Route::middleware(['activity.not_locked', 'throttle:team-request'])->group(function () {
            Route::put('/profile', [PlayerProfileController::class, 'updateProfile']);
            Route::post('/profile/photo', [PlayerProfileController::class, 'uploadPhoto'])->middleware('throttle:upload');
            Route::post('/matches/{matchId}/apply', [PlayerProfileController::class, 'apply']);
            Route::put('/applications/{applicationId}/respond', [PlayerProfileController::class, 'respond']);
            Route::put('/applications/{applicationId}/cancel', [PlayerProfileController::class, 'cancel']);
            Route::post('/team-requests', [PlayerProfileController::class, 'storeTeamRequest']);
            Route::get('/team-requests', [PlayerProfileController::class, 'teamRequests']);
            Route::put('/team-requests/{id}/cancel', [PlayerProfileController::class, 'cancelTeamRequest']);
        });
    });

    Route::middleware(['terrain.owner', 'module.maintenance:terrain'])->prefix('owner')->group(function () {
        Route::get('/terrains', [TerrainOwnerController::class, 'index']);
        Route::get('/terrains/{id}', [TerrainOwnerController::class, 'show']);

        Route::middleware(['activity.not_locked', 'throttle:upload'])->group(function () {
            Route::post('/terrains', [TerrainOwnerController::class, 'store']);
            Route::put('/terrains/{id}', [TerrainOwnerController::class, 'update']);
            Route::delete('/terrains/{id}', [TerrainOwnerController::class, 'destroy']);
            Route::post('/terrains/{id}/images', [TerrainOwnerController::class, 'uploadImages']);
            Route::delete('/terrains/{terrainId}/images/{imageId}', [TerrainOwnerController::class, 'destroyImage']);
            Route::put('/terrains/{id}/cover', [TerrainOwnerController::class, 'setCover']);
        });

        Route::get('/stats', [TerrainOwnerController::class, 'stats']);
        Route::get('/overview', [TerrainOwnerController::class, 'overview']);
        Route::get('/analytics/overview', [TerrainOwnerController::class, 'overviewAnalytics']);
        Route::get('/analytics/details', [TerrainOwnerController::class, 'analyticsDetails']);
        Route::get('/bookings', [TerrainOwnerController::class, 'upcomingBookings']);
        Route::get('/managers', [BookingController::class, 'getManagers']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::put('/terrains/{id}/toggle-status', [OwnerTerrainController::class, 'toggleStatus']);
            Route::put('/terrains/{id}/working-hours', [OwnerTerrainController::class, 'updateWorkingHours']);
        });

        Route::get('/terrains/{terrainId}/calendar', [BookingController::class, 'getOwnerCalendar']);

        Route::middleware(['activity.not_locked', 'throttle:booking-manage'])->group(function () {
            Route::put('/bookings/{bookingId}/status', [BookingController::class, 'ownerManageBooking']);
            Route::delete('/bookings/{bookingId}/force', [BookingController::class, 'forceDeleteBooking']);
            Route::delete('/bookings/{bookingId}', [BookingController::class, 'forceDeleteBooking']);
            Route::delete('/terrains/{terrainId}/clear-bookings', [BookingController::class, 'bulkClearBookings']);
            Route::post('/terrains/{terrainId}/clear-bookings', [BookingController::class, 'bulkClearBookings']);
            Route::post('/terrains/{terrainId}/guest-bookings', [BookingController::class, 'ownerCreateGuestBooking']);
            Route::put('/bookings/{id}/approve', [OwnerBookingController::class, 'approve']);
            Route::put('/bookings/{id}/reject', [OwnerBookingController::class, 'reject']);
            Route::put('/cancellation-requests/{cancellationId}', [OwnerBookingController::class, 'handleCancellation']);
        });

        Route::get('/cancellation-requests', [OwnerBookingController::class, 'cancellationRequests']);

        Route::get('/terrains/{terrainId}/slot-closures', [SlotClosureController::class, 'index']);

        Route::middleware('activity.not_locked')->group(function () {
            Route::post('/terrains/{terrainId}/slot-closures', [SlotClosureController::class, 'store']);
            Route::delete('/terrains/{terrainId}/slot-closures/{closureId}', [SlotClosureController::class, 'destroy']);
        });
    });
});

// Smart Genie (الجني الذكي) - Contextual Assistant Routes
Route::prefix('genie')->middleware('throttle:60,1')->group(function () {
    Route::get('/context', [GenieController::class, 'context']);
    Route::get('/open-tournaments', [GenieController::class, 'openTournaments']);
    Route::get('/faq/{slug}', [GenieController::class, 'faq']);

    // Protected personal endpoints
    Route::get('/my-next-match', [GenieController::class, 'myNextMatch']);
    Route::get('/my-team-rank', [GenieController::class, 'myTeamRank']);
    Route::get('/my-last-result', [GenieController::class, 'myLastResult']);
    Route::get('/today-matches', [GenieController::class, 'todayMatches']);
    Route::get('/pending-results', [GenieController::class, 'pendingResults']);
    Route::get('/team-registrations', [GenieController::class, 'teamRegistrations']);
    Route::get('/today-bookings', [GenieController::class, 'todayBookings']);
    Route::get('/free-slots', [GenieController::class, 'freeSlots']);
    Route::get('/pending-bookings', [GenieController::class, 'pendingBookings']);
});
