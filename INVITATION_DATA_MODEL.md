# Invitation data model

Two invitation kinds. Both keep their own table. State shown to users is derived, not stored.

## 1. Player call-ups: `player_match_requests` (extended)

The existing table already handled `invite` / `apply`. Migration `2026_12_05_000001` adds:

| Column | Type | Meaning |
|---|---|---|
| `message` | text (was string) | the private note, up to 500 chars, line breaks kept |
| `invited_by` | FK users, null on delete | the manager who sent the invite |
| `expires_at` | datetime | reply deadline, never after the match time |
| `viewed_at` | datetime | first time the player opened it |
| `responded_at` | datetime | time of accept or decline |
| `cancelled_at` | datetime | time the manager cancelled it |
| `reminder_count`, `last_reminded_at` | int, datetime | reminder anti-spam |
| `dispatch_status` | string | `notified` / `not_notified` (in-app record created or not). Delivery to the device is not tracked |

Indexes: `(invited_by, created_at)` for the quota and `(match_request_id, type, status)` for tracking. Unique `(player_id, match_request_id)` is unchanged: one row per player per match. A cancelled row is reopened, never duplicated.

## 2. Tournament invitations: `tournament_invitations` (new, `2026_12_05_000003`)

| Column | Meaning |
|---|---|
| `tournament_id`, `team_id` | unique pair |
| `recipient_id` | the team's manager when it was sent |
| `sender_id` | the committee user (tournament organizer) |
| `message` | optional note |
| `status` | `sent` / `accepted` / `declined` / `cancelled` |
| `expires_at` | capped at `registration_end_at` |
| `viewed_at`, `responded_at`, `cancelled_at`, `reminder_count`, `last_reminded_at`, `dispatch_status` | same meaning as above |

**`accepted` means interest only.** Nothing here writes `tournament_teams`. Registration stays the existing `POST /manager/tournaments/{id}/register` flow.

## 3. Preference: `users.accepts_tournament_invitations` (`2026_12_05_000002`)

Boolean, default true. When false, the team does not appear in committee discovery.

## 4. Favorites

Reuses the existing morph `favorites` table: the manager's favorite players use morph `user`, the committee's favorite teams use morph `team`. Favorites are private and never notify anyone.

## 5. Derived state (`InvitationState::of`)

`cancelled` > `accepted` / `declined` > `expired` (`expires_at` in the past and no answer) > `viewed` (`viewed_at` set) > `sent`.
