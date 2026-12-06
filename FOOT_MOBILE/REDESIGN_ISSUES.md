# Open issues

## Needs the owner (backend or accounts)
- **Security:** `POST /api/register-terrain-details` has no sign-in check. Anyone who knows an owner's phone or user
  ID can overwrite their pitch and add approved bookings. The pitch setup screen relies on this endpoint, so the fix
  needs both sides (keep the registration token and require it).
- Managers get no sign-in token at registration, so team setup is offered after their first sign-in.
- The backend only adds guest bookings; it never edits or deletes them.
- Privacy: public `GET /api/v1/tournaments/{id}/teams` returns `manager_name` and `manager_phone`.
- `GET /api/v1/home` platform contacts look like placeholders (0600000000).
- SMS code sign-in: approved, needs backend work.
- Guest booking: needs backend support; confirming a booking requires an approved manager with a team.
- `EXPO_PUBLIC_API_URL` in `.env` points to a dead tunnel; the phone app needs a working URL.
- Android Google Maps key.

## App
- The floating dashboard button still covers content inside role dashboards, with a wrong label.
- Check the top spacing on a phone: duplicate status-bar padding was removed; web cannot show it.
- Check score order on a phone: on web the right-to-left team order and the "home - away" text can disagree.
- Global search over all content is not built (backend has `/v1/search`, `/search/suggest`, `/search/popular`).
- Many screens have hard-coded Arabic, so French and English are incomplete.
- Many screens use fixed colours, so dark mode is inconsistent.
- Screens with their own title bar under the global header need removing (not audited yet).
- The floating mode button's dashboard and auth checks never match (it uses `pathname` with route groups).
- Web preview shows "Invalid style property of direction".
- The match share text still uses an emoji (message content, not an icon).
- Pitch filters redesign (bottom sheet) not started.

## Pitch booking (found 2026-12-04)

- **Fixed locally 2026-12-04, not deployed:** `POST /api/v1/bookings/confirm` returns 500 "Undefined variable $date" on every request. In `backend/app/Domains/Booking/Services/BookingService.php` the outer conflict closure has `use ($dateStr, $start, $end)` but the inner one needs `$date`. `main` has the same code. Fix: add `$date` to the outer `use`. Fixed with the owner's approval (`$date` and `$dateStr` added to both `use` lists); production still has the bug until deployed.
- **Fixed locally 2026-12-04, not deployed:** public `GET /api/terrains/{id}/slots` sent booker names, guest names and reason text containing them. `BookingController@getTerrainSlots` now removes them; production still sends them until deployed.
- **Open:** the booking conflict message (`SlotAvailabilityService`, `team?->name ?? guest_name`) can still name a guest to a signed-in user. Free-text closure reasons and private bookings' team names are still public.
- `price_per_hour` and the charged `price_per_team` can differ; the owner should decide which is right.
- A pitch with neither `price_per_team` nor `total_price` is booked at 0.
- No favourite-pitch endpoint.
- Pitch type labels from `stadiumTypeLabel` are Arabic only; most header titles are Arabic only.
- On web preview the header back button sits next to the logo in Arabic; check on a device.

## Screen polish pass (2026-12-04)

- No backend for team join requests or invitations; the two squad tabs were removed.
- Add player has no photo picker; the unusable "required" photo card was removed.
- Player home shows the booking's team as the opponent next to the player; confirm what the booking really means.
- Preview mock shapes are wrong for challenge feed, live match, match details and player booking detail (preview only).
- Long-press debug log button is no longer reachable inside role areas (floating button hidden there).
- Tab bar height is fixed (70) in admin, committee and terrain tab layouts; check the gesture-bar inset on a device.
- Manager screens still hardcode light colors and Arabic strings.
- "AJI NQSSRO" is used in text; the wordmark reads "Aji n9sro".

## Backend: new groups_knockout tournaments had no groups (fixed locally, 2026-12-04)

`cleanupEmptyGroups` deleted the empty groups before the draw could fill them. Fixed with an early return in
`TournamentSetupService` (owner approved). Not deployed.

## Backend: third-place match wiped the final (fixed locally, 2026-12-04)

`TournamentBracketService::resolveOddFolds` read the one-match third-place round as an odd round, so finishing it
deleted the final's teams (starting the final answered 500). The round is now skipped. Not deployed. Found during
the organizer walkthrough; changes server code that the web uses too.

## Backend: notes from the match screens (open)

- A finished result cannot be undone (`DELETE .../result` always answers 422); it can only be corrected.
- Clearing penalties on a corrected result stores 0-0 instead of null; the app hides 0-0.
- Event minutes are per half; the app converts from the match minute.
## Homepage (phase 1)
- No Android SDK or emulator on the development machine: no device screenshots yet.
- LTR not testable: the app ships Arabic only. The hero title is placed on the artwork's physical right in every language.
- Hero artwork is 410px wide from the contact sheet and looks soft on dense screens; 1080px text-free files would fix it.
- The reference grid shows الفرق, المباريات and الحجوزات; a visitor has no such screens, so the grid uses التحديات, الملاعب and مباشر instead.
