# AJI NQSSRO — Redesign progress

Master reference: `AJI_NQSSRO_MASTER_UX_UI_SKILL.md` (the spec governs every design and engineering decision).

## Decisions

- **Palette:** keep the current brand (`#A8FF24` lime, `#101418` charcoal) — user decision. This departs from spec section 03; the tokens are not replaced.
- **Logo:** placeholder reserved in the header and splash, same box size, so the official logo drops in without layout changes (user decision).
- **News:** build on mobile (user decision). Backend today has only per-tournament news (`GET /v1/tournaments/{tournament}/news`, `GET /v1/tournaments/{tournament}/news/{news}`); no global news feed exists. User chose a general news feed. Built now on the existing per-tournament endpoints (client-side merge). A global read-only endpoint would be better and still needs an explicit go-ahead for the backend change (spec section 11).
- **PDF scope (user decision):** the design package is used only for the splash screen (mascot, tagline, emblem, buttons). Every other screen keeps our own style where ours is better. The PDF's home layout, placeholder counters and centre mascot nav button are not used.
- **Bottom nav:** centre mascot button rejected (user). The five-tab bar stays.
- **Search scope (user decision):** global search covers all content (tournaments, teams, players, pitches). Not built yet.
- **SMS OTP sign-in (user decision):** approved to replace password sign-in. Needs backend work (OTP endpoint and SMS provider) before the phone button works. The splash's phone button currently goes to the existing sign-up path.
- **Brand name:** the wordmark shows `APP_NAME` ("AJI NQSSRO") until the name is confirmed (`Aji n9sro` vs `أجي نقصرو / AJI NQSSRO`).
- **Cleanup:** approved by user. Removed four unused reference images (`assets/ref-blue-shirt-icon.png`, `ref-green-tactics-btn.png`, `ref-tactics-icon.png`, `ref-trash-icon.png`). Kept `ScreenHeader` and `ManagerFloatingHeader` (still imported). Kept `src/preview/`, `app/(public)/preview.tsx`, and the admin and committee screens.

## Stage status

| Stage | Status |
|---|---|
| Design-system approval (tokens, header, bottom nav) | Approved by user; implemented: header logo placeholder, spec typography names added (`src/theme/typography.ts`) |
| Logo asset | Placeholder in the global header and its drawer (`src/components/ui/LogoPlaceholder.tsx`). Also replaced in the auth index, add-booking and terrain onboarding. No file in `app/` or `src/` imports the drawn logo now (`AjiNqssroLogo.tsx` is unused but kept). |
| Global header | Exists per role group; logo slot now a placeholder. Checked in browser (guest home, desktop viewport): placeholder shows once. |
| Global bottom navigation | Approved and implemented: `src/components/navigation/AjiNqssroTabBar.tsx` now takes labels from translations (`nav.*`, added `nav.stadiums` and `nav.challenges` in ar/en/fr), uses Cairo at 12px, and keeps 48px touch targets. Checked in browser (guest, mobile viewport): bar at the bottom, labels in French with Cairo, active tab heavier. Still hardcoded: the pending-manager alert text (Arabic only). |
| Radius | Spec asks for 12px cards; the redesigned screens use 18px. Not changed. Open question: switch cards to 12px? |
| Pitch discovery and booking (signed-in path) | Implemented, uncommitted: `app/(public)/stadiums.tsx` (search via `q`, city, type, format and coverage filters, list and map), `stadiums/[id].tsx` (details, sticky "احجز الآن"), `stadiums/[id]/book.tsx` (date, time, duration, review, confirm), `src/components/stadium/PitchCard.tsx` and `PitchMap.tsx`, `useConfirmBooking` in `src/api/stadiums.ts`. Real API data only. `tsc` and eslint clean. Open: guest booking (phone and OTP) needs the backend; the confirm endpoint requires an approved manager with a team, so players cannot book yet; Google Maps Android key is an owner step; FR and EN strings not added. |
| Current screen | Splash done. Login, home, tournaments, matches, live and news use the existing screens in our style. Next items need a new APPROVED. |

## Screen inventory (public, Part A)

| # | Screen | Route | Status |
|---|---|---|---|
| 01 | Splash | `app/index.tsx` (session-restore loader) and `app/(public)/onboarding.tsx` (first-launch splash) | Loader: logo placeholder, app name and a spinner while the saved session is read. Redirects unchanged. First-launch splash rebuilt from PDF screen 01: mascot (`assets/brand/aji-mascot.jpg`, used as-is in a rounded frame, navy background kept, no recolour), emblem with app name, tagline "الكرة تجمعنا", three highlights, subline, "ابدأ دابا" (to landing), "تسجيل بالرقم الهاتفي" (to account type, SMS note), and skip. The 3-slide carousel was removed. Copy is Arabic and Darija; FR and EN not added. `tsc` and eslint clean. Not verified visually (no Expo web server here). Check on a device. |
| 02 | Onboarding | `app/(public)/onboarding.tsx` | Restyled on theme and Cairo; added Previous; buttons use new `onboarding.*` keys in ar/en/fr (the old `common.next` means "next week"). Wired in: a guest's first launch shows the slides once (flag in `src/services/onboarding.ts`), then the landing page. Checked in browser: three slides, Next, Previous on the last slide, Finish goes to the landing page. Web storage is in-memory, so the flag resets on a full page reload there; on Android it persists (SQLite). Illustrations are the existing drawn art, not yet reviewed. |
| 03 | Login / register / recovery | `app/(auth)/*` | Login and register rewritten on theme tokens and Cairo (logic, routes, validation messages and API calls unchanged). Hand-drawn SVG badge and celebration graphic in register replaced with standard icons. Checked in browser: login renders; register (terrain owner) renders in Cairo with labelled inputs; empty submit shows the danger-coloured error. Not checked: the success screen and the generic role form (manager, player, committee). Forgot and reset: Cairo and font tokens only. Manager sign-in (`app/(auth)/manager-auth.tsx`) rewritten on theme tokens and Cairo, logic unchanged. User decisions applied: Google button removed, language selector removed from this screen, coach illustration and background replaced by an icon tile, security banner removed. The top bar uses `LogoPlaceholder`, per the logo decision. `tsc` and eslint clean. Checked in browser (375px): login and register tabs render, no horizontal overflow. |
| 04 | Role selection | `app/(auth)/account-type.tsx` | Rewritten on theme tokens and Cairo; the four self-registrable roles (player, pitch owner, manager, committee) match `SELF_REGISTRABLE_ROLES`. Background photo and card photos removed (user decision); each card now shows a Lucide icon in a primary-muted tile. Header still uses `assets/role-header-logo.png` (open: swap for `LogoPlaceholder` to match the logo decision). `tsc` and eslint clean. Checked in browser (mobile 375x812): four cards with icons and labels, Cairo fonts, no background. The "Invalid style property of direction" console line persists and is not from this file; open. |
| 05 | Public home | `app/(public)/index.tsx` | Reviewed this session. Hardcoded hex colours (white, lime, black) replaced with theme tokens (`textOnDark`, `primary`, `textOnPrimary`, `charcoal`). Card and hero radius set to 12px (user decision). Unused stadium-card styles removed. Logic unchanged. `tsc` and eslint clean. Checked in browser (375px): hero with lime action, action cards render; no page-level overflow. Not checked: live, challenge, stadium and tournament blocks with real data (depend on the backend). |
| 06 | Tournaments | `app/(public)/tournaments/index.tsx` | Reviewed this session. Richer page (user request): featured tournament card with cover, stats strip (ongoing, upcoming, teams counted from the loaded list), filter chips (all, ongoing, upcoming), category and edition chips on cards. Built only from fields the list already returns. Live pill text uses `textOnPrimary` (was hardcoded black). Card, result and empty-state radius 12px (user decision); thumbnail 8px (nested). Logic unchanged. `tsc` and eslint clean. Checked in browser (375px, via `/preview`): header and the three sections render with empty states; no overflow. Not checked: cards and results with real data (the preview has none). Open: a result opens under the first tournament's route, because the live-match feed has no `tournament_id`. Needs a backend field. |
| 07 | Upcoming matches | `app/(public)/tournaments/[id]/matches.tsx` | Reviewed this session. Summary, match and empty cards set to 12px (user decision). Summary box hidden when the tournament has no name, location or dates. Team names allow two lines. Tokens already in use; logic unchanged. `tsc` and eslint clean. Checked in browser (375px, via `/preview` and the tournament detail's "عرض الكل"): date headers, filter chips and match cards render; no overflow. Open: the screen's default filter is "الكل"; the stage name says "upcoming", so the default could be "القادمة" if you want it. |
| 08 | Live matches | `app/(public)/live/*` | Reviewed this session. Hardcoded colours on the badges and scoreboard replaced with tokens (`textOnPrimary`, `textOnDark`). Cards and scoreboard radius 12px (user decision). Logic unchanged. `tsc` and eslint clean. Not verified in browser: the preview mock has no live feed (no live section on home, no `/live` data), so the list and detail screens were not rendered. Needs mock live data or a device check. |
| 09 | News (general feed) | `app/(public)/news/index.tsx`, `app/(public)/news/[tournamentId]/[newsId].tsx` | Built on the existing per-tournament endpoints, no backend change: `src/api/publicNews.ts` (`useNewsFeed`) fetches `/v1/tournaments/{id}/news` for each tournament in the first page of the list (one request per tournament) and merges them, newest first. Cards: cover, tournament chip, title, date. Detail: `/v1/tournaments/{id}/news/{news}`. Not in the bottom bar (the five-tab bar is unchanged); no entry point from the home screen yet (decision needed). Empty and error states in place. `tsc` and eslint clean. Not verified in browser: the preview mock has no news data. Open: the feed covers only the first 20 tournaments; news `content` is shown as plain text, so HTML content would show its tags; a global `GET /v1/news` would replace the N+1 requests (backend change, not approved). |
| 10 | Role dashboards | `app/(manager)/index.tsx`, `app/(player)/index.tsx`, `app/(admin)/index.tsx` (pitch owner and committee use the shared `HomeShell`) | Reviewed this session. Manager: fabricated fallbacks removed (team name "نجوم زاكورة", 24 players, 8 matches, 5 wins, rank 12, 320 points, a January 2025 date, 3 unread notifications, an invented opponent "أطلس زاكورة"); missing values now show "—" or an empty state. Emoji stat icons replaced with Lucide icons. Decorative PNG icons and the background photo replaced with icon tiles. Player: shortcut accents unified to the brand, tips banner on tokens. Admin: the "المستخدمين" tile showed the pending-approvals count with a "+"; now "—" (no total-users endpoint). Emoji removed from greeting and toast. Radius 12px. `tsc` and eslint clean. Browser (375px, via `/preview`): manager and admin render; no overflow. Not checked: player dashboard in the browser; pitch owner and committee (shared shell). Open: admin logs-and-bugs card title and button are hardcoded French/English text, and the admin greeting is English for non-Arabic locales. |

## Known blockers

- General news feed needs a backend endpoint (see Decisions).
- Owner screens still show French labels (localisation pending).
- Admin and committee groups are not on the shell yet.
- Dark-mode header title readability (pre-existing).

## Full rebuild (master brief)
Checkpoint of the app before it: `refs/checkpoints/aji-rebuild-start`. Nothing is committed.

Done:
- Public screens no longer show invented data or false success (team page, match detail, challenge detail).
- Fake booking and "challenge created" screens now redirect; dead buttons fixed.
- Cairo applied through one text component; new wordmark; official mascot; new launch screen.
- One header: removed duplicate status-bar spacing; role dashboards not re-checked.
- Missing backend import fixed (pitch detail returned error 500).
- Sign-in, registration (one form for all roles), role choice, password recovery and account status screens
  rebuilt on one layout with AR / EN / FR strings.
- Pitch setup is now one screen (details, photos, existing bookings) that reports success only when the server
  accepts. The old intro and booking screens redirect to it. Team setup was left unchanged.
- Team setup is one screen at `(manager)/team-setup`, opened from the manager dashboard until completed.
  The four unreachable screens were removed. Dropped fields the server never stored (description, region,
  team type, social links) and colours (refused until approval).

Not done: visual redesign of most screens, role dashboards, global search, French and English, dark mode,
device and width testing. See NAVIGATION_AUDIT.md and REDESIGN_ISSUES.md.

## Icon system

Done across the app; see [ICON_SYSTEM.md](ICON_SYSTEM.md) for inventory, architecture and gaps.

## Smart pitch booking page (`/(public)/stadiums/[id]`)

Workflow: pitch info, date (14 days), free 60-minute start times, other reservations, summary, "احجز الآن".
The old `/stadiums/[id]/book` route redirects to this page. The shared header and tab bar are unchanged.

- Reused: `usePublicStadium`, `useStadiumSlots`, `useConfirmBooking`, `useAuth`, `AppHeader`, public tab bar, theme and i18n.
- Created: `src/components/booking/PitchBooking.tsx` (SectionTitle, DateStrip, SlotGrid, ReservationList), `src/utils/bookingSlots.ts`.
- API: `GET /v1/stadiums/{id}`, `GET /terrains/{id}/slots?date=`, `POST /v1/bookings/confirm` (`booking_type: match`).
- Price: `price_per_team ?? total_price`, which is what the server charges; `price_per_hour` is not used.
- Success text follows the returned status (`pending` shows "awaiting confirmation").
- Privacy: only team names are read from reservations; booker, guest names and reason text are ignored; private bookings are not listed.
- Permissions: guests are sent to sign in; the server allows only approved managers with a team.
- Not in the design's header: favourite (no backend). Share sits under the pitch facts.

Test results (2026-12-04):
- `node --test src/utils/bookingSlots.test.mjs`: 4 passed. `tsc --noEmit`: passed.
- Browser against the local backend: date change, slot selection, summary, three columns at 360 and 430, Arabic and French, light and dark, no booker or guest name shown (reservation data injected in the browser).
- Booking submission, API level against the local database (after the server fix): 201 `pending`, 200 DH, 60 minutes; repeat 409; slot shown as booked with the team name in the app; cancelled afterwards and the slot freed.
- Not exercised: the app button itself (web preview cannot keep a login), so success, error and duplicate-tap UI are untested.
- Not tested: Android emulator or device (no Android SDK on this machine), English, screenshots on Android.

## Screen polish pass (2026-12-04)

- Removed invented data: sample players, stats, age and nationality (squad, player detail), preselected fake player and fake search results (add player), fake pending requests and invitations, "approved" badge on pending managers.
- Fixed actions: "view profile" opens the player; "make captain" calls the API; a failed member add shows the error instead of creating a duplicate player.
- Squad position filters now match API values (goalkeeper, defender, midfielder, forward).
- Player detail rebuilt with shared components and the shared bottom bar.
- Match screens: mirrored rows, off-brand greens, white-on-lime text, detail crash on missing lists.
- Lime icons/text on light surfaces, committee/admin tab bar clipping, brand name in strings, missing translations, corrupted dash.
- Checked in web preview at 375 wide, Arabic, light. Preview data is mocked or empty for most role screens.
- Not checked: Android, dark mode, French/English, populated match and booking details, any write action.

## Visual pass, second round (2026-12-04)

- Lime icons and text on light surfaces switched to the text color.
- Fixed: manager match screens read `hostTeam`/`opponentTeam` but the API sends `host_team`/`opponent_team`, so team names never showed.
- Fixed: match info rows, home news card margins, duplicated pitch card details, committee cards, admin filter chips, empty organizer row.
- Match screens: calmer section headers and card borders.
- Not seen with content: player match and booking detail, live match, filled challenge. Not checked: Android, dark mode, French, English.

## Committee tournament flow (2026-12-04)

Built on existing endpoints, no backend change: create and edit tournament, team registration link (needs
`EXPO_PUBLIC_WEB_URL`), approve/reject join requests (with the WhatsApp activation message), add/rename/remove
teams, payment mark/unmark, group draw (automatic, manual move, confirm/unlock, reset, rename group), group and
league fixture generation, reopen registration.

Checked: tsc clean; eslint unchanged at the baseline; `node --test src/utils/tournamentForm.test.mjs`; screens in
the web preview with temporary mock data (removed afterwards); the same requests run against the local database
inside a rolled-back transaction (groups_only and league).

Not checked: Android device, dark mode, FR/EN layout, real share sheet, a real login in the app.
Not built: knockout draw and bracket, fixture scheduling/rescheduling, squads, referees, stadiums, branding.

## Organizer walkthrough: match day (2026-12-04)

- Match screen `(committee)/tournaments/match`: details, schedule + pitch (override on server warning), start,
  half-time, second half, finish with penalties for level knockout matches, score-only entry, correction,
  postpone/cancel/restore, record and delete events.
- Squad screen `(committee)/tournaments/squad` (from the team dialog): add several players, include/exclude.
- Fixtures tab: matches, knockout bracket (create, place teams, propose and confirm draw, champion), standings,
  statistics. `ResultEntryModal` removed.
- Checked: tsc clean, eslint at the 28-problem baseline, 13 node tests, screens in web preview with temporary mock
  data, server requests in rolled-back local transactions.
- Not checked: Android device, the new screens against a live local server from the app, extra time,
  league format end to end.
- Not built: referees, lineups, player of the match, match statistics entry, news, gallery, sponsors, branding,
  regulations, discipline, tournament pitch list.

## Match screen redesign (Hallmark, 2026-12-05)

Presentation only in `src/screens/MatchScreen.tsx`: charcoal scoreboard leads, one primary control under it, team
switch + event tiles + shirt-number player tiles, one events timeline, schedule folded once a date exists.
Calls, validation and translation keys unchanged. Checked in web preview with temporary mock data; not on Android.

## Match screen rebuilt after the web control room (2026-12-05)

The Hallmark version was rejected: the page must be fast. It now follows `simpleFrontend` (OneTapEventSheet, PlayersTab, NotesMvpTab).

- Compact scoreboard with a running clock, then the match control, then three tabs: players, events, referee and notes.
- Both teams as photo cards (number when there is no photo), pitch and bench, goal/card/substituted marks, add a player in place.
- Tap a player, tap the event: recorded with the current minute. Substitution shows the bench. Penalty goal, own goal and missed penalty are a second row.
- Undo bar pinned at the bottom after each event.
- Four referee roles, add a referee, match notes. Postpone, cancel and restore kept.
- Not ported from web: the client-side clock pause and the player-of-the-match picker (an existing choice is preserved on save).

Checked with temporary preview mock data (removed): goal, second yellow, substitution, undo, referee save. Not checked on a device or against the running backend from the new UI.


## Committee journey and match command center (2026-12-05)

- Committee dashboard shows the real tournaments and a new-tournament button (was an always-empty placeholder).
- Tournament screen: five-stage road and a next-step card.
- New/edit tournament: three steps (tournament, date and place, rules).
- Match: fixed header with logos, one team at a time, event marks under each player, lime selected state.

Screens checked with temporary preview data. Against the local backend: registration from the app, pending blocked (403), approval, login, tournament create and open registration. The app cannot sign in on web by design (secure storage is phone only), so the signed-in screens still need a run on a phone. Spec text arrived cut off and without its reference image. Spec colours off-white #F0F2ED and slate #68737C differ from the app theme and were not changed. Dark mode and fr/en not viewed.


## Denser, livelier match screen (2026-12-05)

Five players per row; the team names on the scoreboard switch teams; end-half button moved under the players while live; pulsing live dot (respects reduce-motion), score jump, haptic feedback (phone only, not testable on web). No new dependency. Checked with temporary preview data.


## Dense dashboard and tournament page (2026-12-05)

- Dashboard: one compact row per tournament (running ones first, dark with live dot); buzz on tap.
- Tournament: name, status, stages and next step in a fixed header; four stats on one line; four fixtures views on one line.
- Fixtures: one compact row per match. Fixed the score showing on the wrong sides in Arabic.

Checked at 375px in Arabic with temporary preview data (removed). Not checked: phone, haptics, dark mode, fr/en.


## Preview mode removed, one-tap role sign-in (2026-12-05)

- Deleted `src/preview/` and `app/(public)/preview.tsx`; the app only talks to the real API.
- Development builds with `EXPO_PUBLIC_DEV_PASSWORD` in `.env` list the five roles on the login screen; each does a normal sign-in with the seeded local account. No backend change. Remove `DevQuickLogin` before release.
- `.env` now points to the local server on the LAN.
- Web (owner's choice): in development with `EXPO_PUBLIC_DEV_PASSWORD`, the token is kept in memory only, so sign-in works in a PC browser and is lost on reload. Local `backend/.env` allows origin `localhost:8082`. All five roles verified in the browser.


## Tournament organisation, one step at a time (2026-12-05, UI UX Pro Max)

- The five stages are the only navigation (overview/teams/draw/fixtures tabs and the next-step card removed).
- One button pinned under the page does the next thing or leads to it (`barAction`, tested). Cancelling sits last in the setup stage.
- Same `Panel` surface for teams, draw and statistics; compact team rows; confirm-draw on top.
- Form: two steps, +/- counters, formats explained, quick start dates, optional settings folded.

Viewed in the web build at 375px with local data (read only). Not done: a full run from creation to champion, phone, dark mode, fr/en.
- Full run in the web build on the local server (tournament 29): create, 4 teams, auto draw, schedule, start, one live match with a goal, direct results, knockout bracket and draw, penalties, third place, final, champion. Fixed on the way: generate-fixtures button was below the groups.
- Open: no screen to set a match's date or pitch (server route `PUT .../fixtures/{fixture}` exists); match lists do not show the penalty score.

## Schedule builder and collapsing header (2026-12-05)
- Tournament page, matches stage: header shrinks to the stage tabs (124px to 52px), no animation when reduce motion is on.
- "Schedule" view: automatic or empty hand-filled schedule before the start; per match day, hour, pitch and teams (`ScheduleEditor`, `ScheduleForm` shared with the match screen); send as text to teams. Knockout matches too.
- Knockout create/propose buttons are outline until the tournament starts, so "start" stays the only primary.
- No backend change.
- Open: pitches not registered on the platform cannot be named; empty hand schedule is not offered for leagues; ; knockout editor and phone device not exercised.
- Schedule editor redesigned as a bottom sheet: day strip and hour grid from pitch booking, pitch cards with free/busy, pinned summary and save, teams folded once known. The match's own pitch no longer reads as busy.
- Register a team by hand (`TeamSheet`, `committeeFreeTeam.ts`): crest, name, city, players; the same sheet edits a committee-created team later, players also from the squad screen. Verified on web only (local tournament 32). Open: the server has no manager-phone field for committee-created teams.
- Team contact phone for committee-registered teams: migration `2026_12_07_100000_add_contact_phone_to_tournament_teams_table` (run locally only), free-team requests/controller, resource shows it only on committee routes. Test `tests/Feature/Committee/FreeTeamPhoneTest.php` written, not run.
- Found, NOT changed: public `GET /api/v1/tournaments/{id}/teams` returns manager_name and manager_phone of team managers without sign-in (`TournamentTeamResource`).

## Committee journey: squad, draw, team identity, match editing, cards, Arabic first (2026-12-05)

**Squad:** four position sections with ready slots (number + name), keyboard "next", saved one by one so a refused row stays; name, number, photo and position editable later.

**Draw:** automatic, seeded (levels 1/2/3, not stored), or by hand; a complete group gets a colour (stripe + name, calm palette); groups renamable.

**Team identity:** crest on top, name under it (`components/tournament/Crest.tsx`); logos are never boxed or clipped; a team without a logo gets a charcoal shield with its first letter. Pressing a team anywhere in teams/draw opens `TeamMenu` (squad, name/logo, call, payment, remove, move group, its matches).

**Match editing:** `ScheduleEditor` = restore, swap sides, postpone, cancel, send to teams, match page, crest-based team picker (same team can never be on both sides), "a week after its date".

**Cards:** `components/ui/TileCard.tsx` for tournaments, squad players, owner fields.

**Arabic first:** stored en/fr ignored and the language switcher removed (dictionaries kept; add 'fr' to `AVAILABLE` in `I18nProvider`); `row-reverse` removed where it undid RTL; `extra.forcesRTL` in app.json (needs a new native build).

**Checks:** tsc clean, eslint 27 (11 errors, 16 warnings, all older), `node --test src/utils/*.test.mjs` 26 pass. Web only; no phone run.
**Browser-checked:** tournament cards, draw groups, team menu, postpone → restore → swap → reschedule (tournament 31, local), pot sheet opens, public tournaments and stadiums are RTL.
**Not browser-checked:** running a pot draw, renaming a group, moving a team from the menu, match scoreboard, standings, player cards on manager/player/public team screens, owner fields, the pages whose rows were un-reversed (manager home, challenges, public match pages, booking).
**Still rows, not cards:** bookings, applications, notifications, users, approvals, matches lists of managers/players.

## Art system, match room and Signature Hero (2026-12-05)

- Art system: see ASSET_LIBRARY.md.
- Match room (`screens/MatchScreen.tsx`, `components/match/PlayersBoard.tsx`): rebuilt to the owner's mockup in the light theme. Pause and added time are shown disabled: committee tournament routes support neither.
- Signature Hero: `components/ui/SignatureHero.tsx` on public tournaments, news, public profile. Reference image not received; wave drawn from the written brief.
- Checked on web only (360/390/430, one dark pass). No Android run, no English/French pass (app is Arabic-only).

### Match room: end-match safety
- "End match" is hidden until the last 10% (`FINISH_WINDOW`, `utils/matchDay.ts`) of the second half's configured length; shown in extra time and penalties; never in the first half or the break.
- It sits in its own row above the bar and always asks for confirmation with both names and the score.
- There is no pause or manual clock correction on the server: the clock is the time since the half's start.
- A match abandoned early cannot be ended from the app before that window.

## Pause and added time (replaces "shown disabled" above)
- `POST /committee/tournaments/{t}/fixtures/{f}/clock` takes `paused` or `added_minutes` (0-30), during a half only.
- Resuming moves the half's start forward by the time stopped. New columns: `clock_paused_at`, `first_half_added_minutes`, `second_half_added_minutes` (migration 2026_12_07_200000, run locally only).
- The website control screens are unchanged: their clock keeps counting while paused.
- Test written, not run: `backend/tests/Feature/Committee/MatchClockTest.php`.

## Visitor privacy
- Without a sign-in the API gives no manager or owner names and no phone numbers. Personal profile pages and sending a friendly challenge need a sign-in.

## Hero pack
- Artwork cropped from the owner's contact sheet into `assets/hero/` (light and dark, 340px wide, no lettering). Titles are native text.
- Used on: home, tournaments, news, pitches, challenges/matches, my team, bookings, account.
- Not used: `players` (the app has no players list page). Thin section-title banners: waiting for the owner's confirmation.

## Homepage correction (UX Pro Max, owner kept the pack artwork)
- Large hero: title in the sky, artwork full width, thicker asymmetric lime wave with a white thread (the wave is shared by every hero).
- The charcoal booking block is now a light card with the flat `kick` illustration.
- `components/home/SectionTitleBanner.tsx` heads every home section.
- Checked in the browser at 360, 390 and 430, light and dark, Arabic. Not checked: Android device, LTR (only Arabic is enabled), live and today's match sections (no local data).
## Homepage to the owner's reference (phase 1 only)
- Header: 1dp divider (was hairline) in the shared `AppHeader`, so every page has it.
- Large `SignatureHero`: full-width artwork, rounded top corners, the title (Cairo 32, smaller on narrow screens) with a lime stroke on the artwork's right side, 26dp wave. Home uses `assets/hero/home_wide_*.jpg`, a wider crop; its right side is washed to sky to hide the pack's own lettering.
- `BookingPromo` card: white, 20dp radius, «احجز ملعبك الآن», lime action to the pitches list, flat `pitch` illustration.
- `components/home/QuickActionGrid.tsx` replaces `ActionCategoryCards`: 3 x 2 cards with a lime foot wave, only screens a visitor has (tournaments, challenges, pitches, live, news, account). The separate news card is gone (news is in the grid).
- `SectionTitleBanner` icon is optional; the quick-action heading uses the larger no-icon form.
- Tournaments went back to the medium hero: its artwork puts the trophy under the title in the large layout. Phase 3 will handle it.
- Checked in the browser at 360, 390, 430, light and dark. Not checked: Android device, LTR.

## Phase 3: the homepage system on every section (owner approved the homepage)
- One `SignatureHero` composition for every size: the pack artwork across the screen, its right side washed to sky, a real Cairo title with a lime stroke, 26dp wave. Heights and title sizes per size live in `PACK` (large 150–180/32, medium 124–148/26, compact 104–120/22).
- All 18 pack files re-cropped the same way (`assets/hero/<page>_wide_<light|dark>.jpg`).
- Large: home, tournaments. Medium: challenges, pitches, news, manager matches, player matches, team (manager and player). Compact: bookings (manager, player, terrain owner), accounts. No hero on forms, settings, dialogs, dashboards or the match command center.
- Tournaments page section heads use `SectionTitleBanner`.
- Browser check: tournaments, pitches, challenges, news and account as a visitor at 390 light, tournaments at 360 dark. Role pages (manager/player matches, team, bookings) built and type-checked but not opened in the browser this round.
- Page ground (owner chose "faint pitch lines"): `components/ui/PageBackdrop.tsx`, a fixed layer of pitch markings (5–8% opacity) and a lime breath at the top. In `Screen` (all role screens) and the public pages with their own root (home, tournaments, matches, bracket, challenges, pitches, pitch page, live, news, account).
- Consistency pass (owner picked all four groups after the audit):
  - Role dashboards: no second avatar under the header's; `SectionTitleBanner` heads (HomeShell, player home, committee "بطولاتي"); `QuickActions` use the home page's cards with the lime foot wave (two by two for four, else three a row); manager card heads are a light lime band, not black.
  - One tab bar look: the manager's black active pill is gone; committee and admin (`expo-router` Tabs) get the same lime mark, Cairo label and 1dp border through `tabIcon()` in `src/navigation/tabOptions.tsx`.
  - Manager team and matches: the duplicate title block under the hero is gone (its sentence is the hero subtitle); "مباراة جديدة" and the accept buttons are lime with charcoal text; active mode tab text was white on lime, now charcoal; team category shows its Arabic name (كبار, ناشئين, أطفال) instead of the stored code.
  - Live gets a medium hero and an illustrated empty card with a way to the tournaments; news empty state is an illustrated card; tournament page heads use `SectionTitleBanner`; a pitch without photos shows the flat pitch drawing.
  - Motion: `LiveDot` beats on every live mark (live list, tournament status, match status, tournaments list); `Rise` brings the hero title and the quick-action cards in one after another. Both stay still when the phone asks for less motion.
- Hero picture fix: the pack image was sized by its 410px file width and sat to the right, leaving a strip on the left on phones narrower than that. `SignatureHero` now gives the picture an explicit full width and height (`packImage`). Checked at 430: the picture spans 0 to 430.
- Hero title alignment: the title block was `alignItems: flex-end`, which in this RTL layout pushed the words left of their area. Now it stretches and the text is right-aligned (`titleArea`, `titleStroke`).
- Pitches page: the hero is now the first thing on the page, full width, above the search and filters (list and map alike), with the subtitle «ابحث عن ملعبك واحجز وقتك».
- Known: the tournaments featured cards keep their dark style.

## Pitches page: cards and filters (latest)
- Filters are one panel: the city row and the option row (type, player format, covered, outdoor) share one chip: lime with a check when chosen, soft grey otherwise. Chips no longer stretch or drift.
- Each pitch is a card: 170px picture, availability badge at the start (lime "متاح الآن" or quiet "غير متاح"), price pill on the picture at the end, name, location, chips (type, format, capacity, covered), and a "عرض الملعب" footer with a lime arrow. Only values the API gives are shown.
- Checked at 390px: panel and chip rows aligned, cards span 16 to 374px, no horizontal overflow (scrollWidth 390).
- Not yet checked: dark mode, the detail page, map mode after the change.
- Filters are now behind a filter button beside the search bar. The panel is closed by default; the button turns lime when it is open or a filter is set, and shows the count of active filters.

## Tournaments discovery page (spec pasted by the owner)
- Hero: "البطولات" with the subtitle from the spec, on the existing pack artwork.
- Search: "ابحث عن بطولة أو مدينة..." searches the name and the city (`location`). The list payload has no organizer, so organizer search is not offered.
- Filter button beside the search. It opens a bottom sheet with status, city (only the cities in the data), format (only the formats the backend accepts, labelled), and start date (any / within 30 days / after 30 days). Edits stay in a draft until "تطبيق"; closing discards them. The button shows the count of applied filters. No permanent chips.
- Featured: derived from real status (ongoing first, then registration closing soonest, then the next upcoming), since the API has no featured flag. Shown on the unfiltered view only, with "اكتشف البطولة".
- Sections, each shown only when it has items, no tournament repeated: featured, التسجيل مفتوح, البطولات الجارية, بطولات قادمة, بطولات منتهية, آخر النتائج (unfiltered view only).
- Card (`src/components/tournament/TournamentCard.tsx`): lime accent strip, the tournament's own picture or illustration with its logo, status badge (lime when active), name, city, date, team count.
- Shared rules in `src/components/tournament/tournamentData.ts`; filter sheet in `TournamentFilterSheet.tsx`.
- Not done, needs a decision or a backend contract: "سجل فريقك" (no registration workflow on the public side), a featured flag in the API, organizer hero/logo upload (see the tournament detail work), the tournament detail page tabs, guest sign-in prompts for actions, French/English LTR (the app is Arabic only).
- Checked at 390px in the browser: sections render, the sheet opens, "قادمة" applied shows only the upcoming section and the badge shows 1. tsc and eslint are clean on the changed files. Dark mode and the 360/430 widths are not yet checked.

## Tournament details and knockout bracket (refinement)
- Details hero: the organizer's cover, with the official logo as its own badge at the start corner (only when `logo_url` exists). The cover no longer draws the logo a second time.
- Facts: a 2-column grid with lime icons, for teams, start date, format, location and organizer (organizer only when the API gives one). Missing values are left out.
- Tabs: a horizontal scroll bar; the active tab has a 3dp lime indicator.
- Bracket header: tournament name, "الإقصائيات", and the current phase (the first round with an undecided match, or "انتهت البطولة").
- Bracket views: "قائمة" (the existing list, stage names from the backend's `stage`) and "الشجرة كاملة" (one column per round, connector stubs, horizontal scroll so columns never compress).
- Winner: the winning row is lime. Final: larger cards, larger logos, a trophy on its round title.
- Checked in the browser: details at 390 light (2x2 grid, lime tab indicator), bracket list at 390 light, full bracket at 390 light, full bracket at 360 dark.
- Not done: match venue and match number (the fixture payload has no venue field; `match_id` is not shown), organizer hero/logo upload (backend contract), French/English LTR, full Android device screenshots, and 430 for these two screens.
- In the full bracket the first column opens at the start side, so the final sits off-screen until the user scrolls. Worth a look.

## Match page and team page (identity pass)
- Match page: the old green hard-coded palette is replaced with the app tokens (charcoal scoreboard, lime for the winner and the live state, Cairo). Same data, same share button, same four sections (details, stats, standings, lineup).
- Stats tab: the possession and shots figures were hard-coded and are removed. It now shows goals, yellow and red cards from the match events, and says so when there are none.
- Team logos on the scoreboard and in the standings open the team page.
- Team page: charcoal identity panel with the crest on a white disc and the rank in lime; figures for the tournament (points, played, W/D/L, goals) from the standings row, or the team's totals when the team is not in a group; city, group, category and manager only when given; recent matches with both crests; squad with numbers.
- Form chips: only W, D and L are shown; the backend does not seem to send `form` yet, so they are usually hidden.
- Checked in the browser at 390 light: match page loads, logo opens the team page, no horizontal overflow on either page.

## Team page: follow, share, notifications
- Follow: a bell button "متابعة الفريق" in the identity panel, using the existing team Follow (`POST /v1/follow`, `DELETE /v1/follow/team/{id}`). The state comes from `is_following` on the team page and is kept optimistic until the refetch. Guests see "سجّل لمتابعته" and go to sign-in. Errors show a toast.
- Share: a round button that shares text only (team name, rank, points, tournament name). No link is invented.
- New information: description, primary stadium, captain, upcoming matches (up to 5), tournament announcements (up to 3). Gallery is not shown yet.
- Fixed: the team page read `homeTeam` / `logo_path`, but the API returns `home_team` / `logo_url`, so team names in the match lists were empty.
- Backend (not run, per the test rule): followers of a team now get `followed_team_started`, `followed_team_goal` and `followed_team_finished` notifications, through `TeamFollowerNotifier`. These types are not yet in the mobile notification preferences screen.
- Checked in the browser at 390 light, as a guest: names and scores show, no horizontal overflow. Not checked: the signed-in follow toggle, upcoming matches (no sample team has one), dark mode, 360 and 430.
