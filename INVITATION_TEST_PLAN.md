# Invitation test plan

## Automated (written, **not run**: tests run only on request)

`backend/tests/Feature/Invitation/SmartInvitationTest.php`, 10 service-level tests:
discovery consent and no phone · send plus duplicate skip · another manager gets 403 · reminder cooldown · cancel then reopen · expired derived state · committee discovery respects the opt-out · tournament send caps the deadline · accept does not register and returns next_action=register · a second answer gets 409.

Run when asked: `php artisan test --filter=SmartInvitationTest`

## Already done

- A smoke script on the local DB inside a rolled-back transaction: 24/24 checks passed, and no rows were left behind.
- Migrations: up, rollback and re-migrate checked locally (`--path` on the three new files only).
- `php -l` on every changed PHP file; mobile `tsc --noEmit` and eslint are clean.

## Manual checklist (device)

1. Manager: call up 3 players with a two-line note. The tracking screen shows 3 as waiting.
2. Player: open from the notification; it shows as viewed for the manager. Accept, and the player joins the match.
3. Decline from another player: the manager gets a decline notification.
4. Remind twice, then a third time: refused. A reminder within 24 h: refused.
5. Committee: invite 2 teams to an open tournament. A manager accepts, the team is **not** registered, and "تسجيل الفريق" goes to pending.
6. Switch off tournament invitations: the team disappears from committee discovery.
7. Screen widths 360, 390 and 430, in light and dark.

## Not covered

Mobile unit tests, push delivery on a real device, reschedule or cancellation notices to invitees.
