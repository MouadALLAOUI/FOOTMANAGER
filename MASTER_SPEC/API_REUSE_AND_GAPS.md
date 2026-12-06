# API reuse and gaps

## Reuse as it is
- Auth / approval / roles: `/api/auth/*`, admin approval controllers.
- Subscriptions: `PlansController`, `MySubscriptionController`, `Admin/PlanController`, `Admin/UserSubscriptionController`, `SubscriptionService::{authorizeFeature, authorizeResource, subscribe}`.
- Settings switches: `Admin/SettingsController` + the `settings` table (`subscriptions_enabled`, `commercial_ad_*`).
- Tournament sponsors and partners: committee CRUD `TournamentSponsorController`; public `GET /public/tournaments/{id}/sponsors`.
- Invitations, call-ups, join: `/manager/invitations/*`, `/committee/.../invitations`, `/manager/tournaments/{id}` (+ register).
- Notifications: `NotificationService::push` + push job.

## To add (all behind switches that default to OFF)
| Area | Endpoints |
|---|---|
| Advertisers | `admin/advertisers` CRUD + archive |
| Placements | `admin/ad-placements` (list, update price/state/size); seeded with the 7 keys from §3.3 |
| Campaigns | `admin/campaigns` CRUD, `/{id}/submit`, `/approve`, `/reject` (reason), `/pause`, `/resume`, `/end`; overlap check |
| Delivery | `GET /ads?placement=HOME_TOP_BANNER` (public, returns only approved, scheduled, in-window campaigns **and** only when `ads_enabled`) |
| Tracking | `POST /ads/{campaign}/impression` (visible ≥ 50 % for ≥ 1 s, rate-limited, deduplicated per session), `POST /ads/{campaign}/click` |
| Reports | `admin/campaigns/{id}/report` (impressions, clicks, CTR with 0 handled), CSV export logged |
| Sponsorships | `admin/sponsorships` (link an advertiser + tournament + level + period + agreed value; feeds `tournament_sponsors` display) |
| Commissions | `admin/commission-rules` CRUD + `POST admin/commission-rules/simulate` (no write to money tables) |
| Finance (test) | `admin/finance/summary` (agreed / paid / due, `is_test` flag) |
| Audit | `admin/audit-logs` (filter by actor, action, entity) + automatic logging of switches and approvals |
| Subscription checkout (sandbox) | `POST /subscriptions/checkout`, `POST /webhooks/payments/{provider}` (signature + idempotency key), status `past_due` |
