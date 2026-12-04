# AJI NQSSRO — Application completion plan

Status: DRAFT, waiting for the owner's decision on scope order (see section 4).
Companion file: `REDESIGN_CHECKLIST.md` (126 of 130 route/screen entries still open).

## 1. What exists today (from the repository)

Route groups under `app/`:

| Group | Role served | Screens (checklist entries) |
|---|---|---|
| `(public)` | guest / anyone | home, tournaments, stadiums, challenges, match, team, booking confirm, preview |
| `(auth)` | signed-in users | add-booking and account flows |
| `(manager)` | team manager (approved) | team dashboard and management |
| `(player)` | player | player dashboard |
| `(terrain)` | pitch owner | pitch management and bookings |
| `(committee)` | tournament organiser | tournament workspace |
| `(admin)` | administrator | admin screens (web-first, see section 3) |

Shared layout: each screen currently renders its own `AjiNqssroHeader` and, in some screens, its own `AjiNqssroTabBar`. There is no single shell that owns the header and tab bar for every route.

## 2. What the request asks for, mapped to phases

The request (AJI NQSSRO complete architecture command) asks for:

1. A global shell: fixed header and fixed bottom navigation in the root layout, with content scrolling between them. Today this does not exist; every screen duplicates it. Changing it touches every route.
2. Role-aware navigation in that shell, with every item leading to a real screen.
3. A dashboard, management screens, detail pages, forms and states (loading, empty, error, success) for each role.
4. A completion matrix verified in the running app.

The request also says "do not invent unsupported business features" and "do not modify the Laravel backend or API contracts without approval". Both rules are kept in this plan.

## 3. Open questions that block parts of the work

- **Administrator:** the admin screens are web-first. Should the mobile app include any admin screens, or leave admin to the web?
- **Shell change:** moving the header and tab bar into the root layout changes every route at once. Confirm this change is wanted now, before role screens.
- **Backend gaps:** for each role, the API must already support the action. Gaps (for example, tournament gallery or news, if no endpoint exists) are documented as blockers, not faked.

## 4. Proposed order (needs the owner's choice)

1. **Shell first** (root layout, fixed header, role-aware fixed bottom bar, safe areas, scroll area). Then the existing screens stop carrying their own bars.
2. **One role at a time**, each finished end to end and checked in the browser: player → team manager → pitch owner → tournament organiser. Administrator last, depending on section 3.
3. **Completion matrix** per role, screen, navigation path and verification status, filled in from the running app.

Doing all roles in a single turn is not feasible to verify; each role is a separate pass.

## 4a. Decisions recorded

- Order: shell first, then roles one by one (owner's choice).
- Bottom bar: shown on tab pages only (home, stadiums, challenges, tournaments, profile). Detail pages show only their back header and use full height.
- Shell progress (public group): the bottom bar now lives in `app/(public)/_layout.tsx` and shows only on the five tab routes. Removed from home, stadiums, challenges, tournaments and profile, and from the matches detail page. Checked in browser: bar visible on stadiums, hidden on tournaments/4. Headers are still per page (fixed above the scroll area, not yet in the shell). Not yet checked: home and challenges in the browser.
- Header progress (public group): the header now lives in `app/(public)/_layout.tsx` for the five tab routes, with each tab's title and buttons in one config table. The five tab pages no longer render their own header, and their top-inset padding moved to the shell. Stadiums lost its back button because it is a tab root. Checked in browser (light): home and stadiums show one header and one bar; tournaments/4 keeps its back header with no bar. Challenges and profile also checked in browser (light): one header each, correct bar tab active.
- Bar inset: fixed. The shared bar now uses the device bottom inset (22 when there is none). Checked in browser (light): profile bar renders as before.
- Known shell gaps: when moving from a tab page to a detail page the header disappears and the content shifts up for a moment.
- Player group shell: `app/(player)/_layout.tsx` is now a Stack with the same pattern (header and bar on the five tabs only). The bar has a new `player` mode (home, matches, bookings, team, profile). Tabs replace instead of pushing, so tab switches no longer stack pages (applies to every mode). The shared `Screen` skips its own top/bottom safe-area edges under the shell (via `TabShellContext`). The in-screen `ScreenHeader` was removed from the team, bookings and matches screens. Checked in browser (preview persona "لاعب محلي"): bookings, team, profile and matches show one header and the right active tab. Matches crashed on an undefined feed row; guarded in `PlayerMatchesScreen` (missing `matches` array = empty).
- Player gaps: the home greeting still scrolls with the content (not in the shell header). The team empty state shows French text ("Vous n'êtes pas encore dans une équipe"), not localised. Phone-size check not reliable in this pane (emulation cropped); verified via DOM.
- Manager group shell: `app/(manager)/_layout.tsx` is now a Stack. The shared `ManagerFloatingHeader` (bell, logo, greeting and avatar) is the shell header on the manager tabs (home, team, matches, profile). Removed the inline brand headers from the dashboard and the squad screen, the in-screen floating header from the matches list, and the duplicate tab bars from the matches list, create and match-detail screens. Removed an invented unread-count fallback (`?? 3`) from the squad screen. Checked in browser (preview persona "مدير فريق (معتمد)"): dashboard, team and matches each show one header and one bar, and the bar switches tabs with no error.
- Manager gaps: create and match-detail pages keep the manager floating header (no back button) because they are detail pages; they need a back header in a later pass. The profile tab uses the shared ProfileScreen. Not checked: the manager profile tab in the browser, and the bookings/settings/notifications detail pages.
- Pitch owner (terrain) group shell: `app/(terrain)/_layout.tsx` is now a Stack with the same pattern (header and bar on the four tabs: home, bookings, fields, profile). The bar has a `terrain` mode. The owner's pending-stadium sync effect is kept unchanged. `ScreenHeader` was removed from the bookings and fields screens. Checked in browser (preview persona "صاحب ملعب"): the four tabs change route with no error, and the fields tab shows one header and one bar. The fields empty state rendered the text "map-pin" instead of an icon; fixed (`FieldsListScreen` now passes a MapPin element). `tsc` clean.
- Live matches (phase 2, done): `src/api/liveMatches.ts` reads `GET /v1/live` and `GET /v1/live/{match}` (polled every 20 s). Screens: `app/(public)/live/index.tsx` (list, empty state) and `app/(public)/live/[id].tsx` (scoreboard, events timeline, statistics matched by team id, stat rows only when both teams have a value). The home page shows "مباشر الآن" only when the feed has a match. Labels in `src/components/live/liveLabels.ts` (no raw enum values shown). Checked in the browser against the real local API with one match temporarily set to live (37', 1-0), with two test events and two statistics rows. Those test changes were reverted: match 1 is back to finished 3-0 and the test rows are deleted. `tsc` and eslint clean. Not verified: the live feed's behaviour on a real device and the token-based public share page (`/v1/live/{token}/data`).
- Reference-pack plan (approved): phase 1-3 discovery and proposal done; phase 4 started. Bracket: `useTournamentBracket` (`src/api/publicTournaments.ts`) reads `GET /v1/tournaments/{id}/bracket`; new screen `app/(public)/tournaments/[id]/bracket.tsx`; a "عرض الشجرة الإقصائية" button on the tournament page appears only when rounds exist. Checked against the real local API and in the browser: tournament 4 has no rounds, so the empty state renders; tournament 1 has three locked rounds with unplayed fixtures, which render with "بانتظار الفريق" and no score (the card hides scores for scheduled, warmup, cancelled and postponed matches). Not verified: fixtures with real team names and a winner, because tournament 1's draw is confirmed and locked, so filling it would change real draw data. `tsc` and eslint clean.
- Cleanup pass (user decision): removed the developer screens `app/(public)/dev/*` and their entry in the preview catalog. Manager create-match and match-detail pages now show a back header (`AjiNqssroHeader showBack`) instead of the floating header; checked in browser (create page). Matches list guards its three lists with `Array.isArray` after a device-only crash ("(intermediate value) || []).map is not a function") that did not reproduce on web. Back-header audit: settings had no header or back button in any role group; it now uses `AjiNqssroHeader showBack` (checked in browser; the back button is in the DOM and partly covered by the preview persona pill). Every other detail route already has a header or back control (checked by reading the screens). Still inconsistent: `SquadMemberDetailScreen` (team/[id]), `add-player` and the `(auth)/team-setup*` onboarding pages use their own custom headers instead of the shared one. Not yet done: unifying those custom headers, and the design unification beyond the shells. Admin and committee screens are still in the app (the user chose not to remove them).
- Pitch owner preview data: the owner persona now has one field (`/owner/terrains`, id 1) and one pending booking for 2026-12-03 18:00 (`src/preview/mockApi.ts`, owner-only section). Checked in browser: fields list shows the field, field detail `/fields/1` renders, bookings tab shows the booked slot and the pending request, and booking detail `/bookings/1` renders with approve/reject buttons. Fixed mojibake (`â€“`, `Â·`) in the booking request subtitle in `OwnerBookingsScreen.tsx`.
- Pitch owner gaps: settings and notifications pages not yet checked in the browser. Detail screens (field, booking) render French labels inside an Arabic app (e.g. "Détails de la réservation", "Approuver"); localisation pending. The "Invalid style property of direction" dev toast is the pre-existing account-type warning, not terrain-specific.
- Previous state: not started. Only the manager group uses a `Tabs` navigator; the public group is a plain `Stack`. 14 files render `AjiNqssroHeader` and 7 render `AjiNqssroTabBar`, so each screen owns its own chrome.
- Next concrete step: build a shared `AppShell` (header slot, scroll body, bar on tab routes) and apply it to the `(public)` group as the pilot, then remove the per-screen header and bar from those tab screens.

## 5. Verification status

- Tournament detail (`app/(public)/tournaments/[id].tsx`): redesigned; `tsc` and eslint pass; checked in browser in light and dark.
- Tournament matches (`app/(public)/tournaments/[id]/matches.tsx`): redesigned; `tsc` and eslint pass; empty state checked in browser (light and dark). Fixture-list states with real data not yet checked: the local API's tournament 4 has no fixtures.
- Known shared issue: `AjiNqssroHeader` title is dark-on-dark in dark mode (affects all screens).
- Known web-only issue: `account-type.tsx` `direction` style warning (not fixed, not requested).
