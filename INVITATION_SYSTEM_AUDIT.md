# Smart Invitation Center — Phase 1 audit

Status labels: **Existing and reusable** · **Existing, requires extension** · **Missing** · **Blocked by external configuration**.

Scope of this audit: code read in `backend/` and `FOOT_MOBILE/`. Nothing was changed, migrated or run. No tests were run (CLAUDE.md: tests only when asked).

## 1. Backend

| Area | Finding | Status |
|---|---|---|
| Users and roles | `users.role` (`player`, `manager`, `committee`, admin). `User::isCommittee()` checks `role === 'committee'`. Middleware `committee.approved` guards committee routes. | Existing and reusable |
| Player profile | `PlayerProfile` holds `city`, `position`, `skill_level`, `photo_path`, `visibility` (`public`/`private`) and `contact_visibility` (`public`/`team`/`private`). | Existing, requires extension (no invitation-consent field) |
| Player record | `Player` belongs to a team (`team_id`, `user_id`); a user can be a team player. | Existing and reusable |
| Team and manager | `Team.manager_id` → `users`. One manager is stored per team. A manager controlling several teams is **not** modelled. | Existing, requires extension for multi-team managers |
| Player call-up (match invitation) | `player_match_requests` (`player_id`, `match_request_id`, `type` = `invite` / `apply`, `status`, `message`, `position`). `PlayerRecruitController` already has `search`, `invite`, `applicants`, `respond`. Routes are behind `module.maintenance:recruitment`. | **Existing, requires extension**. This is the core of Workflow A. |
| Duplicate invite | Checked in application code only (`exists()` before `create`). No unique index on (player, match request, type). | Existing, requires extension (race-prone) |
| Player discovery privacy | `PlayerRecruitController::search` filters by optional `city`, not required. It returns profiles of all approved players when no city is sent. | Existing, requires extension (city must be mandatory and consent-aware) |
| **Privacy defect** | `search`, `applicants` call `makeVisible('phone')` on the user, so a manager sees player phone numbers. The spec forbids this. | Existing defect. **Needs your decision (see §6).** |
| Match context | `match_requests` (friendly/challenge) has `host_team_id`, `stadium_id`, date/time, and status. Used by the invite flow. | Existing and reusable |
| Tournament registration | `tournament_teams` with statuses `pending`, `registered`, `rejected`, `cancelled`, `removed`, `withdrawn`, `disqualified`; payment statuses. `TournamentRegistrationService::register` and `joinRequest` (team → tournament) already exist and notify via `tournament_team_request`. | Existing and reusable. Must stay the official registration; do not reuse it for interest. |
| Committee → manager tournament invitation | No model, route or notification for a committee inviting a manager. | **Missing** |
| Tournament ownership | No `committee_id` / owner column found on `tournaments`. Only `created_by` on news and gallery tables. Which committee manages which tournament is **not** clear from the schema. | **Missing or unclear. Needs a decision (see §6).** |
| Favorites | `favorites` (`user_id`, `favoritable_type`, `favoritable_id`) with MorphMap targets `stadium`, `team`, `player`, `match`. `FavoriteController` store/destroy/index/status exist. | **Existing and reusable** for player favorites. Manager favorites for committees need a new target or a separate table (decide, §6). |
| Follow | `follows` (`follower_id`, `followable_type`, `followable_id`) for teams, players, stadiums. | Existing and reusable (not invitations) |
| Notifications | `NotificationService::push` writes `app_notifications`, broadcasts via Reverb, and dispatches push via `PushNotificationService` → `SendPushNotificationJob` (queued). Types are whitelisted; categories in `CATEGORY_MAP`. Preferences per type (`notification_preferences`). Invitation types exist: `player_invite_received`, `player_invite_accepted`/`declined`, `tournament_team_request`. | Existing and reusable. New invitation event types must be added to the whitelist. |
| Device tokens | `devices` via `DeviceService`. | Existing and reusable |
| Queue and realtime | `QUEUE_CONNECTION=database`, `BROADCAST_CONNECTION=reverb`. Push is queued; in-app is written synchronously. | Existing and reusable |
| Invitation expiry, reminders, cancel | No expiry column, no cancel route, no reminder job, no delivery-status column for invitations. | **Missing** |
| Invitation preferences | No "accept invitations" switch on player or manager settings. `NotificationPreference` only controls channels per type. | **Missing** (must be a separate consent setting, not a notification toggle) |
| Anti-spam limits | No per-sender rate limit on invitations found. Route throttles exist elsewhere (`throttle:…`). | **Missing** (propose limits; none defined in policy) |
| Abuse reports | `report` notification type exists; a moderation/report flow for invitations is not found. | Missing for invitations |
| Policies | Policies exist under `app/Domains/*/Policies`. None cover invitations. | Missing for invitations |

## 2. Mobile (FOOT_MOBILE, Expo SDK 58)

| Area | Finding | Status |
|---|---|---|
| Recruitment and applications | `src/screens/PlayerApplicationsScreen.tsx`, `src/components/applications/ApplicationCard.tsx`, `src/api/team.ts` and `managerMatches.ts` already handle applications and invitations for matches. | Existing, requires extension |
| Notifications centre | `src/screens/NotificationsScreen.tsx`, `src/api/notifications.ts`. | Existing and reusable |
| Favorites | No mobile favorites UI for players found in this audit (API exists on the backend). | Existing backend, **missing UI** |
| Tournament screens | `app/(public)/tournaments/*`, team page (just rebuilt with follow). Committee tournament screens under `app/(committee)/tournaments`. | Existing and reusable |
| Auth and role routing | `src/auth/*`, `AuthGuard`, role groups `(player)`, `(manager)`, `(committee)`. | Existing and reusable |
| Theme and typography | `colors` tokens (lime `#A8FF24`, charcoal `#101418`), Cairo via `fontFamily`, RTL-first. | Existing and reusable |
| Deep links | Notification `action_url` is used by `NotificationService`; the mobile router maps paths such as `/player/applications`. A deep link for a single invitation does not exist. | Existing, requires extension |
| Invitation Center screen | None. | **Missing** |

## 3. Gaps that block a safe build

1. **Phone numbers leak to managers** (`PlayerRecruitController`). Existing behaviour, contrary to the spec.
2. **No city-required or consent rule** on player discovery.
3. **No tournament ownership model** for committees (who may invite for which tournament).
4. **No invitation table** with expiry, dispatch status, and DB-level uniqueness.
5. **No multi-team manager model** (the spec mentions it; only `teams.manager_id` exists).

## 4. Proposed compatible approach (not yet implemented)

- Extend, do not duplicate: keep `player_match_requests` for match call-ups and add the missing columns (expiry, responded_at, dispatch status, unique active key). Build tournament invitations as a new table `tournament_invitations` that references `tournaments`, `teams` and the sending user; acceptance records interest only and never writes to `tournament_teams`.
- Favorites for managers by committees: a new favorite target (`manager`) or a small table scoped to the committee user. Decide with you (§6).
- Notifications: add new types to `NotificationService::TYPES` and `CATEGORY_MAP` only.
- No migration runs on production. Local migrations only, reversible.

## 5. Test and verification status

- Backend tests: not run (CLAUDE.md). Needs your explicit go-ahead.
- Mobile: `tsc` and `eslint` were run only on the team page change, not on this feature.
- Browser checks: none for this feature.

## 6. Decisions needed before the build

1. **Run tests?** CLAUDE.md says do not run the test suite unless asked. This spec asks for tests. Do you authorise running backend tests and writing them?
2. **Design skill.** Your memory says to ask Hallmark or UX Pro Max before any design work. Which one for the invitation screens?
3. **Phone leak.** Remove phone numbers from the manager's recruit search and applicants response now? This changes an existing API response (fields removed, not added).
4. **Committee ↔ tournament ownership.** How do we decide which committee members may invite for a tournament: a `created_by` on tournaments, a new `tournament_committee_members` table, or all approved committee users?
5. **Manager favorites scope.** Personal to each committee user, or shared across the committee?
6. **Scope and sessions.** This is several large phases. Build in this session phase by phase, or split into linked sessions (backend player call-up; tournament invitations and registration continuation; mobile player workflow; mobile committee and Invitation Center)?
7. **Branch.** The current branch is `DEV148` with about 185 uncommitted changes from earlier work. Should the feature use a new `DEV###` branch, and which number?


## Decisions taken (2026-12-05)

The user replied "افعل المناسب". The chosen defaults are listed in `INVITATION_IMPLEMENTATION_PROGRESS.md` § Decisions.
