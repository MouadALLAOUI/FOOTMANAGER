# Invitation API

All routes are under `/api`, authenticated with Sanctum. Errors use `{ message }` with the HTTP code listed.

## Manager: player call-ups (recruitment module)

| Method | Path | Notes |
|---|---|---|
| GET | `/manager/invitations/matches` | open matches the manager hosts |
| GET | `/manager/invitations/players/discover?match_id&city&position&q&favorites` | 20 per page. City is required (defaults to the host team's city). Only public, available, approved players. Each row has `selectable` plus a `reason`. No phone numbers |
| POST | `/manager/invitations/players` | `{ match_request_id, player_ids[], message?, expires_at? }`. Returns `{ sent[], skipped[{id, reason}] }` |
| GET | `/manager/invitations/players` | everything the manager has sent |
| GET | `/manager/invitations/matches/{id}` | tracking: invites plus `counts` |
| POST | `/manager/invitations/players/{id}/cancel` | only while still open |
| POST | `/manager/invitations/players/{id}/remind` | 429 within 24 h of the last one, at most 2 |
| POST/DELETE | `/manager/invitations/favorites/players/{playerId}` | |

The send, cancel, remind and favorite routes sit behind `activity.not_locked` and `throttle:team-request`.

## Player

| GET | `/player/invitations?state=` | the player's call-ups |
|---|---|---|
| GET | `/player/invitations/{id}` | details; marks it viewed |

Accept and decline keep using the existing `POST /player/applications/{id}/respond`. It now rejects expired invites (409), records `responded_at`, and notifies the manager on decline.

## Committee: tournament invitations (`TournamentPolicy::manage`)

| Method | Path | Notes |
|---|---|---|
| GET | `/committee/tournaments/{t}/invitations/discover?city&q&favorites&not_invited` | teams of opted-in approved managers |
| POST | `/committee/tournaments/{t}/invitations` | `{ team_ids[], message?, expires_at? }`. At most 30 per batch, tournament draft or open, registration window not passed |
| GET | `/committee/tournaments/{t}/invitations` | tracking with counts and each team's registration status |
| POST | `/committee/tournaments/{t}/invitations/{id}/cancel` and `/remind` | |
| GET | `/committee/invitations` | everything sent across the organizer's tournaments |
| POST/DELETE | `/committee/invitations/favorites/teams/{teamId}` | |

## Manager: tournament invitations received

| GET | `/manager/tournament-invitations` and `/{id}` | the show route marks it viewed. Payload has `registration { status, can_register, next_action }` |
|---|---|---|
| POST | `/manager/tournament-invitations/{id}/accept` and `/decline` | 409 if already answered, expired or cancelled, or the tournament has started or ended. 403 if the user no longer manages the team |
| GET/PUT | `/manager/invitation-preferences` | `{ accepts_tournament_invitations }` |

## Limits (`config/invitations.php`, overridable in env)

note 500 chars · 60 invitations per sender per 24 h (both kinds together) · 30 per batch · 2 reminders, 24 h apart · default reply deadline 72 h.

## Notification types

`player_invite_received`, `player_invite_accepted`, `player_invite_declined`, `invitation_reminder`, `invitation_cancelled`, `tournament_invitation_received`, `tournament_invitation_accepted`, `tournament_invitation_declined`. The data includes `invitation_kind` (`player_match` / `tournament_team`) and `invitation_id`. The mobile `notificationTarget()` uses them to open the right screen.

## Manager asks to join a tournament that still has places

| GET | `/manager/tournaments/{id}` | `{ can_register, remaining_teams, teams_count, my_registration, requires_registration_fee }`. `can_register` is true only while registration is open, at least one place is left, and the team has no live or rejected request |
|---|---|---|
| POST | `/manager/tournaments/{id}/register` | existing endpoint: creates a **pending** request, notifies the organizer (`tournament_team_request`), returns 422 when the tournament is full |

Mobile: `JoinRequestCard` on the public tournament page, visible to managers only.
