# Implementation plan (waiting for owner approval; nothing below is started)

Order = value ÷ risk. Every commercial item ships **OFF**. No real money, no production migration without the owner.

| # | Step | Where | Size | Depends on |
|---|---|---|---|---|
| 1 | `audit_logs` table + an `Auditable` helper; log approvals, role changes, settings switches, plan edits | backend + web admin page | M | — |
| 2 | Commercial switches (ads, sponsorships display, commissions, payments) in `settings`, each with its own server-side check + audit | backend + `admin/settings` | S | 1 |
| 3 | Advertisers CRUD + archive | backend + web `admin/advertisers` | M | 1 |
| 4 | Placements (7 seeded keys, editable price and size) | backend + web `admin/ad-placements` | S | 3 |
| 5 | Campaigns: create, preview, review, schedule, pause, end, overlap rule, URL safety | backend + web `admin/campaigns` | L | 3, 4 |
| 6 | Delivery + visible-impression and click tracking + `AdSlot` components (web + app), labelled "إعلان" / "برعاية", hidden when there is no campaign, never on confirm or live-control screens | backend + web + app | L | 2, 5 |
| 7 | Campaign reports (CTR) + CSV export with an export log | backend + web | M | 6 |
| 8 | Sponsorships linked to advertisers and tournaments with a period; sponsors shown on the mobile tournament page | backend + web + app | M | 3 |
| 9 | Commission rules + simulation screen (no deduction) | backend + web | M | 2 |
| 10 | Finance (test) summary, clearly marked test data | backend + web | M | 5, 8, 9 |
| 11 | Subscription: "my plan" screen in the app; `past_due`; sandbox checkout + signed, idempotent webhook; a sync test web ↔ app | backend + web + app | L | 2 |
| 12 | Mobile i18n: language picker + FR/EN strings for all screens | app | L | — |
| 13 | Small gaps: player favorites, submission states (sending / confirmed / failed), stadium review screen, support escalation, tournament invitations on the web | mixed | M | — |
| 14 | QA plan + tests per step (backend PHPUnit; manual app checklist) | all | — | each step |

Docs from §13 still to create as each step lands: `ADVERTISING_SPECIFICATION.md`, `ADMIN_DASHBOARD_SPEC.md`, `COMMERCIAL_ACTIVATION_GUIDE.md`, `QA_TEST_PLAN.md`, `IMPLEMENTATION_PROGRESS.md`.

Owner decisions are needed before starting (see `EXISTING_FEATURES_AUDIT.md` §7): the genie in the nav, the `(admin)` screens in the app, the timing of mobile i18n, the reference prices as test data.
