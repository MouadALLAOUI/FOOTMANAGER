# Product exploration map

Generated from the code (route files, `router`/`href` targets, data hooks). It is not a record of hand-testing:
what was actually opened in a browser is listed in NAVIGATION_AUDIT.md. Entry points through shared components
(cards, notification links, role redirects) can be missed.

Screens: 85

## Launch `/`

### `/`
- Redirects only.
- File: `app/index.tsx`
- Entry points found: none found
- Destinations: /(auth)/account-blocked, /(auth)/account-pending, /(auth)/account-rejected, /(public), /(public)/onboarding
- Data and actions (hooks): useAuth

## Admin `(admin)`

### `/(admin)`
- File: `app/(admin)/index.tsx`
- Entry points found: none found
- Destinations: /(admin)/approvals, /(admin)/profile, /(admin)/users
- Data and actions (hooks): useAdminApprovalFeed, useAuth, usePublicTournaments, useTerrainCatalog, useToast

### `/(admin)/approvals` — طلبات التسجيل
- File: `app/(admin)/approvals.tsx`
- Entry points found: /(admin)
- Destinations: none (back only)
- Data and actions (hooks): useAdminApprovalFeed, useAdminDecision, useToast

### `/(admin)/notifications` — الإشعارات
- File: `app/(admin)/notifications.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth, useMarkAllNotificationsAsRead, useMarkNotificationAsRead, useNotifications, useToast

### `/(admin)/profile`
- File: `app/(admin)/profile.tsx`
- Entry points found: /(admin)
- Destinations: /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(admin)/settings` — الإعدادات
- File: `app/(admin)/settings.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(admin)/users` — المستخدمون
- File: `app/(admin)/users.tsx`
- Entry points found: /(admin)
- Destinations: none (back only)
- Data and actions (hooks): useAdminActivityLock, useAdminBlockToggle, useAdminUsers, useDebouncedValue, useToast

## Guest / registration `(auth)`

### `/(auth)`
- File: `app/(auth)/index.tsx`
- Entry points found: /(auth)/forgot-password, /(auth)/register, /(auth)/reset-password, /(public)/challenges/[id], /(public)/profile, /(public)/stadiums/[id]/book
- Destinations: /(auth)/account-type, /(auth)/forgot-password, /(public)/preview
- Data and actions (hooks): useAuth

### `/(auth)/account-blocked`
- File: `app/(auth)/account-blocked.tsx`
- Entry points found: /
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(auth)/account-pending`
- File: `app/(auth)/account-pending.tsx`
- Entry points found: /, /(auth)/manager-auth
- Destinations: /(manager)
- Data and actions (hooks): useAuth

### `/(auth)/account-rejected`
- File: `app/(auth)/account-rejected.tsx`
- Entry points found: /
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(auth)/account-type`
- File: `app/(auth)/account-type.tsx`
- Entry points found: /(auth), /(auth)/manager-onboarding, /(auth)/register
- Destinations: /(auth)/register
- Data and actions (hooks): none

### `/(auth)/add-booking`
- File: `app/(auth)/add-booking.tsx`
- Entry points found: /(auth)/stadium-setup
- Destinations: /(terrain)
- Data and actions (hooks): useToast

### `/(auth)/forgot-password`
- File: `app/(auth)/forgot-password.tsx`
- Entry points found: /(admin)/profile, /(auth), /(auth)/manager-auth, /(auth)/reset-password, /(committee)/profile, /(manager)/profile, /(player)/profile, /(terrain)/profile
- Destinations: /(auth)
- Data and actions (hooks): none

### `/(auth)/manager-auth`
- File: `app/(auth)/manager-auth.tsx`
- Entry points found: /(auth)/register
- Destinations: /(auth)/account-pending, /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(auth)/manager-onboarding`
- File: `app/(auth)/manager-onboarding.tsx`
- Entry points found: none found
- Destinations: /(auth)/account-type, /(auth)/register
- Data and actions (hooks): none

### `/(auth)/register`
- File: `app/(auth)/register.tsx`
- Entry points found: /(auth)/account-type, /(auth)/manager-onboarding, /(public)/profile
- Destinations: /(auth), /(auth)/account-type, /(auth)/manager-auth, /(auth)/terrain-onboarding
- Data and actions (hooks): useAuth, useToast

### `/(auth)/reset-password`
- File: `app/(auth)/reset-password.tsx`
- Entry points found: none found
- Destinations: /(auth), /(auth)/forgot-password
- Data and actions (hooks): none

### `/(auth)/stadium-setup`
- File: `app/(auth)/stadium-setup.tsx`
- Entry points found: /(auth)/terrain-onboarding
- Destinations: /(auth)/add-booking, /(terrain)
- Data and actions (hooks): useToast

### `/(auth)/team-setup`
- File: `app/(auth)/team-setup.tsx`
- Entry points found: /(auth)/team-setup-step4
- Destinations: /(auth)/team-setup-step2
- Data and actions (hooks): useAuth, useCities

### `/(auth)/team-setup-step2`
- File: `app/(auth)/team-setup-step2.tsx`
- Entry points found: /(auth)/team-setup, /(auth)/team-setup-step4
- Destinations: /(auth)/team-setup-step3
- Data and actions (hooks): useAuth, useStadiums

### `/(auth)/team-setup-step3`
- File: `app/(auth)/team-setup-step3.tsx`
- Entry points found: /(auth)/team-setup-step2, /(auth)/team-setup-step4
- Destinations: /(auth)/team-setup-step4
- Data and actions (hooks): useAuth

### `/(auth)/team-setup-step4`
- File: `app/(auth)/team-setup-step4.tsx`
- Entry points found: /(auth)/team-setup-step3
- Destinations: /(auth)/team-setup, /(auth)/team-setup-step2, /(auth)/team-setup-step3, /(manager)
- Data and actions (hooks): useAuth

### `/(auth)/terrain-onboarding`
- File: `app/(auth)/terrain-onboarding.tsx`
- Entry points found: /(auth)/register
- Destinations: /(auth)/stadium-setup, /(terrain)
- Data and actions (hooks): none

## Organizer committee `(committee)`

### `/(committee)`
- File: `app/(committee)/index.tsx`
- Entry points found: none found
- Destinations: /(committee)/notifications, /(committee)/tournaments
- Data and actions (hooks): none

### `/(committee)/notifications` — الإشعارات
- File: `app/(committee)/notifications.tsx`
- Entry points found: /(committee)
- Destinations: none (back only)
- Data and actions (hooks): useAuth, useMarkAllNotificationsAsRead, useMarkNotificationAsRead, useNotifications, useToast

### `/(committee)/profile`
- File: `app/(committee)/profile.tsx`
- Entry points found: none found
- Destinations: /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(committee)/settings` — الإعدادات
- File: `app/(committee)/settings.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(committee)/tournaments` — البطولات
- File: `app/(committee)/tournaments/index.tsx`
- Entry points found: /(committee)
- Destinations: /(committee)/tournaments/[id]
- Data and actions (hooks): useCommitteeTournaments

### `/(committee)/tournaments/[id]` — تفاصيل البطولة
- File: `app/(committee)/tournaments/[id].tsx`
- Entry points found: /(committee)/tournaments
- Destinations: none (back only)
- Data and actions (hooks): useCommitteeTournament, useToast, useTournamentCancel, useTournamentDecideRegistration, useTournamentFixtures, useTournamentRegistrationAction, useTournamentRegistrations, useTournamentStandings, useTournamentStart, useTournamentTeams

## Team manager `(manager)`

### `/(manager)`
- File: `app/(manager)/index.tsx`
- Entry points found: /(auth)/account-pending, /(auth)/team-setup-step4, /(manager)/team/[id], bottom bar
- Destinations: /(manager)/matches, /(manager)/notifications, /(manager)/profile, /(manager)/team, /(public)/stadiums, /(public)/tournaments
- Data and actions (hooks): useAuth, useManagerBookings, useManagerMatchRequests, useTeamMembers, useTeamProfile, useUnreadNotificationCount

### `/(manager)/bookings` — الحجوزات
- File: `app/(manager)/bookings/index.tsx`
- Entry points found: /(manager)/terrain/[id]
- Destinations: /(manager)/bookings/*
- Data and actions (hooks): useManagerBookings

### `/(manager)/bookings/[id]` — تفاصيل الحجز
- File: `app/(manager)/bookings/[id].tsx`
- Entry points found: /(manager)/bookings
- Destinations: none (back only)
- Data and actions (hooks): useConvertBookingToMatch, useManagerBookingDetail, useToast

### `/(manager)/matches`
- File: `app/(manager)/matches/index.tsx`
- Entry points found: /(manager), /(manager)/team/[id], /(public)/challenges/[id], bottom bar
- Destinations: /(manager)/matches/*, /(manager)/matches/*, /(manager)/matches/create
- Data and actions (hooks): useAcceptMatchRequest, useManagerMatchFeed, useManagerMatchRequests, useReceivedChallenges, useRespondToChallenge

### `/(manager)/matches/[id]` — تفاصيل المباراة
- File: `app/(manager)/matches/[id].tsx`
- Entry points found: /(manager)/matches, /(public)/challenges
- Destinations: none (back only)
- Data and actions (hooks): useAcceptMatchRequest, useAuth, useCancelMatchRequest, useConfirmChallengeProposal, useConfirmScore, useDeleteOpenMatchRequest, useDisputeScore, useManagerMatchDetail, useMatchApplicants, useMatchChallengeProposals, useRespondToApplication, useRespondToChallenge, useStartMatch, useSubmitScore, useToast

### `/(manager)/matches/create` — إنشاء مباراة
- File: `app/(manager)/matches/create.tsx`
- Entry points found: /(manager)/matches, /(public)/challenges
- Destinations: none (back only)
- Data and actions (hooks): useCreateMatchRequest, useRegisteredTeams, useSendDirectChallenge, useStadiums, useToast

### `/(manager)/notifications` — الإشعارات
- File: `app/(manager)/notifications.tsx`
- Entry points found: /(manager), /(manager)/team/[id]
- Destinations: none (back only)
- Data and actions (hooks): useAuth, useMarkAllNotificationsAsRead, useMarkNotificationAsRead, useNotifications, useToast

### `/(manager)/profile`
- File: `app/(manager)/profile.tsx`
- Entry points found: /(manager), /(manager)/team/[id], bottom bar
- Destinations: /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(manager)/settings` — الإعدادات
- File: `app/(manager)/settings.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(manager)/team`
- File: `app/(manager)/team/index.tsx`
- Entry points found: /(manager), /(manager)/team/[id], bottom bar
- Destinations: /(manager)/team/*, /(manager)/team/add-player
- Data and actions (hooks): useAuth, useTeamMembers, useTeamProfile

### `/(manager)/team/[id]` — عضو الفريق
- File: `app/(manager)/team/[id].tsx`
- Entry points found: /(manager)/team
- Destinations: /(manager), /(manager)/matches, /(manager)/notifications, /(manager)/profile, /(manager)/team, /(public)/tournaments
- Data and actions (hooks): useChangePosition, useRemoveMember, useSquadMemberDetail, useTeamProfile, useUnreadNotificationCount, useUpdatePlayer

### `/(manager)/team/add-player`
- File: `app/(manager)/team/add-player.tsx`
- Entry points found: /(manager)/team
- Destinations: none (back only)
- Data and actions (hooks): useCreatePlayer

### `/(manager)/terrain` — الملاعب
- File: `app/(manager)/terrain/index.tsx`
- Entry points found: none found
- Destinations: /(manager)/terrain/*
- Data and actions (hooks): useTerrainCatalog

### `/(manager)/terrain/[id]` — حجز ملعب
- File: `app/(manager)/terrain/[id].tsx`
- Entry points found: /(manager)/terrain
- Destinations: /(manager)/bookings
- Data and actions (hooks): useCreateManagerBooking, useTerrainCatalog, useTerrainSlots, useToast

## Player `(player)`

### `/(player)`
- File: `app/(player)/index.tsx`
- Entry points found: bottom bar
- Destinations: /(player)/applications, /(player)/bookings, /(player)/matches, /(player)/profile, /(player)/team
- Data and actions (hooks): useAuth, useMyTeam, usePlayerBookings

### `/(player)/applications` — طلباتي
- File: `app/(player)/applications/index.tsx`
- Entry points found: /(player), /(player)/team
- Destinations: none (back only)
- Data and actions (hooks): useApplications, useCancelPlayerApplication, useRespondToApplication, useToast

### `/(player)/bookings`
- File: `app/(player)/bookings/index.tsx`
- Entry points found: /(player), bottom bar
- Destinations: /(player)/bookings/*
- Data and actions (hooks): usePlayerBookings

### `/(player)/bookings/[id]` — تفاصيل الحجز
- File: `app/(player)/bookings/[id].tsx`
- Entry points found: /(player)/bookings
- Destinations: none (back only)
- Data and actions (hooks): useCancelPlayerBooking, usePlayerBookingDetail, useToast

### `/(player)/matches`
- File: `app/(player)/matches/index.tsx`
- Entry points found: /(player), bottom bar
- Destinations: /(player)/matches/*
- Data and actions (hooks): useMatchFeed

### `/(player)/matches/[id]` — تفاصيل المباراة
- File: `app/(player)/matches/[id].tsx`
- Entry points found: /(player)/matches
- Destinations: none (back only)
- Data and actions (hooks): useApplyToMatch, useCancelApplication, useMatchDetail, useToast

### `/(player)/notifications` — الإشعارات
- File: `app/(player)/notifications.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth, useMarkAllNotificationsAsRead, useMarkNotificationAsRead, useNotifications, useToast

### `/(player)/profile`
- File: `app/(player)/profile.tsx`
- Entry points found: /(player), bottom bar
- Destinations: /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(player)/settings` — الإعدادات
- File: `app/(player)/settings.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(player)/team`
- File: `app/(player)/team.tsx`
- Entry points found: /(player), bottom bar
- Destinations: /(player)/applications
- Data and actions (hooks): useMyTeam

## Guest and signed in `(public)`

### `/(public)`
- File: `app/(public)/index.tsx`
- Entry points found: /, bottom bar, menu
- Destinations: /(public)/challenges, /(public)/challenges/*, /(public)/live, /(public)/live/*, /(public)/news, /(public)/stadiums, /(public)/tournaments, /(public)/tournaments/*
- Data and actions (hooks): useLiveMatches, useLiveTournamentMatches, usePublicMatches, usePublicTournaments, useQuery

### `/(public)/book-match` — حجز ملعب
- Redirects only.
- File: `app/(public)/book-match.tsx`
- Entry points found: none found
- Destinations: /(public)/stadiums
- Data and actions (hooks): none

### `/(public)/booking-confirm` — تأكيد الحجز
- Redirects only.
- File: `app/(public)/booking-confirm.tsx`
- Entry points found: none found
- Destinations: /(public)/stadiums
- Data and actions (hooks): none

### `/(public)/challenges`
- File: `app/(public)/challenges/index.tsx`
- Entry points found: /(public), /(public)/challenges/[id], /(public)/challenges/created/[id], bottom bar, menu
- Destinations: /(manager)/matches/create, /(public)/challenges/*
- Data and actions (hooks): useAuth, usePublicMatches

### `/(public)/challenges/[id]` — تفاصيل التحدي
- File: `app/(public)/challenges/[id].tsx`
- Entry points found: /(public), /(public)/challenges
- Destinations: /(auth), /(manager)/matches, /(public)/challenges
- Data and actions (hooks): useAcceptMatchRequest, useApplyTeamToInvitation, useAuth, usePublicMatches

### `/(public)/challenges/created/[id]` — التحدي المنشور
- Redirects only.
- File: `app/(public)/challenges/created/[id].tsx`
- Entry points found: none found
- Destinations: /(public)/challenges
- Data and actions (hooks): none

### `/(public)/live` — مباشر
- File: `app/(public)/live/index.tsx`
- Entry points found: /(public), menu
- Destinations: /(public)/live/*
- Data and actions (hooks): useLiveMatches

### `/(public)/live/[id]` — مباشر
- File: `app/(public)/live/[id].tsx`
- Entry points found: /(public), /(public)/live
- Destinations: none (back only)
- Data and actions (hooks): useLiveMatch

### `/(public)/news` — الأخبار
- File: `app/(public)/news/index.tsx`
- Entry points found: /(public), menu
- Destinations: /(public)/news/*/*
- Data and actions (hooks): useNewsFeed

### `/(public)/news/[tournamentId]/[newsId]` — الخبر
- File: `app/(public)/news/[tournamentId]/[newsId].tsx`
- Entry points found: /(public)/news
- Destinations: none (back only)
- Data and actions (hooks): useTournamentDetail, useTournamentNewsDetail

### `/(public)/onboarding`
- File: `app/(public)/onboarding.tsx`
- Entry points found: /
- Destinations: none (back only)
- Data and actions (hooks): none

### `/(public)/preview`
- File: `app/(public)/preview.tsx`
- Entry points found: /(auth)
- Destinations: none (back only)
- Data and actions (hooks): none

### `/(public)/profile`
- File: `app/(public)/profile.tsx`
- Entry points found: bottom bar, menu
- Destinations: /(auth), /(auth)/register
- Data and actions (hooks): useAuth, useQuery

### `/(public)/stadiums`
- File: `app/(public)/stadiums.tsx`
- Entry points found: /(manager), /(public), /(public)/book-match, /(public)/booking-confirm, /(public)/stadiums/[id]/book, bottom bar, menu
- Destinations: none (back only)
- Data and actions (hooks): usePublicStadiums

### `/(public)/stadiums/[id]` — تفاصيل الملعب
- File: `app/(public)/stadiums/[id].tsx`
- Entry points found: none found
- Destinations: /(public)/stadiums/*/book
- Data and actions (hooks): usePublicStadium

### `/(public)/stadiums/[id]/book` — حجز الملعب
- File: `app/(public)/stadiums/[id]/book.tsx`
- Entry points found: /(public)/stadiums/[id]
- Destinations: /(auth), /(public)/stadiums
- Data and actions (hooks): useAuth, useConfirmBooking, usePublicStadium, useStadiumSlots

### `/(public)/tournaments`
- File: `app/(public)/tournaments/index.tsx`
- Entry points found: /(manager), /(manager)/team/[id], /(public), bottom bar, menu
- Destinations: /(public)/tournaments/*, /(public)/tournaments/*, /(public)/tournaments/*/match/*
- Data and actions (hooks): useLiveTournamentMatches, usePublicTournaments

### `/(public)/tournaments/[id]` — البطولة
- File: `app/(public)/tournaments/[id].tsx`
- Entry points found: /(public), /(public)/tournaments, /(public)/tournaments/[id]/match/[matchId]
- Destinations: /(public)/tournaments/*/bracket, /(public)/tournaments/*/match/*, /(public)/tournaments/*/matches, /(public)/tournaments/*/team/*, /(public)/tournaments/*/team/*
- Data and actions (hooks): useTournamentBracket, useTournamentDetail, useTournamentFixtures, useTournamentStandings, useTournamentTeams

### `/(public)/tournaments/[id]/bracket` — الشجرة الإقصائية
- File: `app/(public)/tournaments/[id]/bracket.tsx`
- Entry points found: /(public)/tournaments/[id]
- Destinations: none (back only)
- Data and actions (hooks): useTournamentBracket

### `/(public)/tournaments/[id]/match/[matchId]` — تفاصيل المباراة
- File: `app/(public)/tournaments/[id]/match/[matchId].tsx`
- Entry points found: /(public)/tournaments, /(public)/tournaments/[id], /(public)/tournaments/[id]/matches
- Destinations: /(public)/tournaments/*
- Data and actions (hooks): useToast, useTournamentDetail, useTournamentMatchDetail

### `/(public)/tournaments/[id]/matches` — المباريات
- File: `app/(public)/tournaments/[id]/matches.tsx`
- Entry points found: /(public)/tournaments/[id], /(public)/tournaments/[id]/team/[teamId]
- Destinations: /(public)/tournaments/*/match/*
- Data and actions (hooks): useTournamentDetail, useTournamentFixtures

### `/(public)/tournaments/[id]/team/[teamId]` — الفريق
- File: `app/(public)/tournaments/[id]/team/[teamId].tsx`
- Entry points found: /(public)/tournaments/[id]
- Destinations: /(public)/tournaments/*/matches
- Data and actions (hooks): useTeamPage, useTournamentStandings

## Pitch owner `(terrain)`

### `/(terrain)`
- File: `app/(terrain)/index.tsx`
- Entry points found: /(auth)/add-booking, /(auth)/stadium-setup, /(auth)/terrain-onboarding, bottom bar
- Destinations: /(terrain)/bookings, /(terrain)/fields, /(terrain)/notifications
- Data and actions (hooks): none

### `/(terrain)/bookings`
- File: `app/(terrain)/bookings/index.tsx`
- Entry points found: /(terrain), bottom bar
- Destinations: /(terrain)/bookings/[id]
- Data and actions (hooks): useDeleteSlotClosure, useOwnerCalendar, useOwnerTerrains, useToast

### `/(terrain)/bookings/[id]` — تفاصيل الحجز
- File: `app/(terrain)/bookings/[id].tsx`
- Entry points found: /(terrain)/bookings
- Destinations: none (back only)
- Data and actions (hooks): useOwnerCalendar, useOwnerManageBooking, useOwnerTerrains, useToast

### `/(terrain)/fields`
- File: `app/(terrain)/fields/index.tsx`
- Entry points found: /(terrain), bottom bar
- Destinations: /(terrain)/fields/[id]
- Data and actions (hooks): useOwnerTerrains

### `/(terrain)/fields/[id]` — تفاصيل الملعب
- File: `app/(terrain)/fields/[id].tsx`
- Entry points found: /(terrain)/fields
- Destinations: none (back only)
- Data and actions (hooks): useOwnerTerrain, useSetTerrainCover, useToast, useToggleTerrainStatus, useUpdateTerrain, useUpdateWorkingHours, useUploadTerrainImages

### `/(terrain)/notifications` — الإشعارات
- File: `app/(terrain)/notifications.tsx`
- Entry points found: /(terrain)
- Destinations: none (back only)
- Data and actions (hooks): useAuth, useMarkAllNotificationsAsRead, useMarkNotificationAsRead, useNotifications, useToast

### `/(terrain)/profile`
- File: `app/(terrain)/profile.tsx`
- Entry points found: bottom bar
- Destinations: /(auth)/forgot-password
- Data and actions (hooks): useAuth

### `/(terrain)/settings` — الإعدادات
- File: `app/(terrain)/settings.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): useAuth

### `/(terrain)/setup` — إعداد الملعب
- File: `app/(terrain)/setup.tsx`
- Entry points found: none found
- Destinations: none (back only)
- Data and actions (hooks): none

## Changes since generation (2026-12-04)

`/(public)/stadiums/[id]` is now the pitch booking page (details, date, 60-minute times, other reservations, summary, confirm).
`/(public)/stadiums/[id]/book` is a redirect to it.
## Home (visitor) sections
Hero, booking card, quick actions, open challenge, nearby pitches, current tournament, live now and today's match (the last two only when the API has one).
