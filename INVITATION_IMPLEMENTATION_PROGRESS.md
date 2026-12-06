# Invitation implementation progress (2026-12-05, branch DEV148, not committed)

## Done
- Phase 1 audit (`INVITATION_SYSTEM_AUDIT.md`).
- Backend: 3 migrations, a model, 2 services, a quota service, a state helper, 2 form requests, 4 controllers, 31 routes, 6 notification types, `config/invitations.php`.
  - `PlayerRecruitController` now sends through the service, and phone numbers are shown only when public.
  - `PlayerController::respond` now handles expiry and decline.
- Mobile:
  - `src/api/invitations.ts`, `src/components/invitations/parts.tsx`, 6 screens and their routes.
  - Entry points: manager home, match detail, the player's invite cards, the committee's tournament detail.
  - Notification deep links.
- Docs: data model, API, UX map, test plan, this file.

## Decisions (from "افعل المناسب")
- Phone numbers are hidden unless `contact_visibility = public`.
- Committee access goes through `TournamentPolicy::manage`.
- Favorites use the existing table; they are private and never notify anyone.
- Accepting a tournament invitation is interest only; registration stays a separate step.
- Expiry is derived from `expires_at`; no scheduled job.

## Not done / limits
- No expiry notification job; no push delivery receipts.
- No notice to invitees when a match is rescheduled or cancelled.
- Arabic only (no fr/en strings).
- PHPUnit tests are written but not run; there are no mobile tests.
- Not checked in a browser or on a device.

## Owner actions
- Run the 3 migrations on production yourself (`2026_12_05_00000{1,2,3}`).
- Review, then commit.
