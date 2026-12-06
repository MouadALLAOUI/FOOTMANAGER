# Existing features audit: AJI NQSSRO Master Spec v2 (phase 1)

Date: 2026-12-05 · Branch DEV148 · Read-only audit: no code was changed for this phase.
Sources: `backend/` (Laravel), `simpleFrontend/` (the website; `frontend/` is the old app, left out), `FOOT_MOBILE/` (Expo app).
v2 of the spec = v1 + an appendix on one shared subscription for the web and the app.

Legend: ✅ exists and works · 🟡 exists, needs work · ❌ missing · ⛔ out of scope / conflicts with an earlier decision

## 1. Platform and architecture

| Spec item | State | Evidence |
|---|---|---|
| One Laravel API, one shared DB for web and app | ✅ | both clients call `/api` on `backend/` |
| Server is the source of truth | ✅ | mobile uses TanStack Query against the API; no local confirmation |
| Arabic RTL + French and English LTR | 🟡 | web: language switcher (`layout/Navbar.jsx`, `auth/languageSelector.jsx`). Mobile: locale files exist, but only 2 of 264 screens use `useTranslation` and there is no language switch, so it is effectively Arabic only |
| Lime #A8FF24 / Charcoal #101418 / Cairo | ✅ | mobile theme tokens; web Tailwind tokens |
| Header fixed at top, bottom nav fixed, content scrolls | ✅ | `AppHeader`, `AjiNqssroTabBar` (recent redesign DEV148) |
| Genie or assistant in the centre circle of the nav (§4.1) | ⛔ | **conflicts with an earlier owner decision: "no assistant for now", "no centre mascot button in the bottom nav".** Needs the owner to choose |

## 2. Website: admin and control (§2.1, §3)

| Module | State | Where |
|---|---|---|
| Admin dashboard / overview | ✅ | `pages/admin/overview`, `admin/analytics` (`AnalyticsController`) |
| Users, managers, players, committees, owners, approvals | ✅ | `admin/managers`, `players`, `committees`, `owners`, `requests`; approval controllers |
| Roles and permissions (sub-admins) | ✅ | `admin/sub-admins`, `SubAdminController` + `permissions` |
| Teams | ✅ | `admin/teams` (stats, delete modal) |
| Stadiums | 🟡 | owners and facilities exist; there is no admin screen to review stadiums |
| Tournaments (advanced setup) | ✅ | committee web workspace: `pages/committee/tournaments/*` (setup, groups, content, sponsors, export) |
| Notifications | ✅ | `admin/notifications` |
| Complaints / support / moderation | 🟡 | `admin/moderation` (`reports` table: pending → moderated), `admin/messages` (contact). No escalation steps and no per-item action history |
| General settings / feature switches | ✅ | `admin/settings`, `settings` table, `FeatureController`, `subscriptions_enabled`, `commercial_ad_enabled` |
| Subscription plans (packages, prices, features, discounts) | ✅ | `admin/plans` (plan form, feature catalog, pricing editor, discount editor, subscription switch) |
| Assigning a subscription to a user | ✅ | `UserSubscriptionController` → `SubscriptionService::subscribe` |
| **Advertisers** (§3.2) | ❌ | no model, table or screen |
| **Ad placements** (§3.3) | ❌ | only 3 settings keys: `commercial_ad_enabled/_text/_url`, one home text ad (`landing/commercialAd.jsx`) |
| **Ad campaigns** with review, schedule, overlap rule, statuses (§3.4) | ❌ | none |
| Sponsorships (§3.5) | 🟡 | `tournament_sponsors` / `tournament_partners` per tournament (name, logo, link, level, order) managed by the committee. No advertiser link, no period, no agreed value, no admin view across tournaments |
| Commission rules and simulation (§3.6) | ❌ | the word "commission" appears nowhere in the code |
| Finance dashboard, test vs real (§3.7) | ❌ | only `payments` for pitch bookings (`CashPaymentProvider`) |
| Campaign reports (impressions, clicks, CTR) | ❌ | no tracking |
| Report export with an "exported by" log | 🟡 | tournament PDF export exists; nobody is logged as the exporter |
| Audit log of sensitive admin actions (§8) | ❌ | `ActivityLogController` is the **social activity feed** (team created, goal…), not an admin audit log. Only match results have an audit (`match_result_audits`) |

## 3. Mobile app: daily use (§2.2, §4)

| Role | State | Notes |
|---|---|---|
| Player | ✅ mostly | home, profile, applications, invitations/[id], matches, bookings, team, notifications, settings. ❌ favorites screen; ❌ explore teams from the player's own space (public tournaments/challenges exist) |
| Manager | ✅ | home, team, add player, matches, create match, bookings, pitches, invitations center (new), call-up (new), tracking (new), notifications |
| Pitch owner | ✅ | home, fields, bookings, booking detail, setup, notifications, settings |
| Organizer / committee (the same role in this product) | ✅ | tournaments list/detail/edit/new, match (live recording), squad, invitations (new), notifications |
| Admin group `(admin)` in the app | 🟡 | approvals, users. **The spec says heavy admin screens belong on the web.** Keep these as light quick actions, or move them |
| Language switch / FR / EN | ❌ | see §1 |
| Ads or sponsors shown in the app (§4.6) | ❌ | the mobile tournament page does not show sponsors, although `GET public/tournaments/{id}/sponsors` exists |
| Offline states | 🟡 | `OfflineBanner`, `useNetworkStatus`. No local drafts and no "not sent / sending / confirmed / failed" states on submissions |
| Invitations kept apart from registration (§7) | ✅ | done today: `tournament_invitations` + the `registration` block; joining while places are left |

## 4. Subscription: one record for both clients (v2 appendix)

| Requirement | State |
|---|---|
| A single server-side subscription record | ✅ `subscriptions` table, one active row per user (`SubscriptionService::subscribe` expires the previous one) |
| Entitlements checked on the server | ✅ `authorizeFeature` / `authorizeResource` used in matches, stats, terrain, team profile |
| The global switch keeps everything free while off | ✅ `subscriptions_enabled = 0` |
| Statuses PENDING_PAYMENT / ACTIVE / EXPIRED / CANCELLED / PAST_DUE | 🟡 enum `pending, active, expired, cancelled`; no `past_due`; `pending` ≈ PENDING_PAYMENT |
| Buying from the app or the web via a payment provider + verified webhook + idempotency | ❌ no provider, no checkout, no webhook. Only an admin assigns plans |
| The app shows the current plan and dates | ❌ no subscription screen in FOOT_MOBILE (the web has `my-subscription` data via `MySubscriptionController`) |
| A documented sync test (bought in the app → visible on the web) | ❌ |

## 5. Security and commercial OFF (§8, §9)

- ✅ Server-side permissions (policies, middleware `activity.not_locked`, approvals).
- ✅ Phone numbers hidden unless public (done for invitations / recruitment).
- 🟡 One switch per commercial area: `subscriptions_enabled` and `commercial_ad_enabled` exist. Missing: commissions, sponsorship display, payments.
- ❌ An audit log of the switches (who turned a switch on, and when).
- ❌ Checking ad links for safety (no ads yet).
- ✅ No real money is collected: there is only a cash provider for bookings.

## 6. Biggest gaps (to plan)

1. **Direct advertising**: advertisers, placements, campaigns, review and schedule, display in web and app, impression and click tracking, reports. All missing.
2. **Admin audit log** for sensitive actions and commercial switches.
3. **Sponsorships** across tournaments, linked to advertisers, with a period; show sponsors in the mobile tournament page.
4. **Commissions**: rules + simulation only (no deduction).
5. **Finance (test)** dashboard: agreed / paid / due, clearly marked as test data.
6. **Subscription in the app** (read-only plan and dates) + the payment flow skeleton (OFF), `past_due`, idempotent webhook (sandbox only).
7. **Mobile i18n** (FR / EN + switch).
8. Minor: player favorites screen, submission states, stadium review screen, support escalation.

## 7. Decisions the owner needs to take

1. Genie or assistant in the nav: the spec asks for it, an earlier decision said no. Which one stands?
2. The `(admin)` screens in the app: keep them as quick actions, or remove them (web only)?
3. Mobile languages: translate the whole app now (large), or after the commercial work?
4. Planned prices (§10): enter them as admin-editable reference data in test mode only?

## 8. Owner decisions (2026-12-05)
1. Genie in the nav: **no**. The earlier decision stands; spec §4.1 is out of scope.
2. The `(admin)` screens in the app stay as **quick actions** only; heavy admin work stays on the web.
3. Start with **steps 1-2**: the admin audit log and the commercial switches.
4. Reference prices (§10) go in the database as **admin-editable reference data, test only**, never shown as a live offer.
