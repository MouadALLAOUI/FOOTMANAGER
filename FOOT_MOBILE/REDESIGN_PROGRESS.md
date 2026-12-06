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
