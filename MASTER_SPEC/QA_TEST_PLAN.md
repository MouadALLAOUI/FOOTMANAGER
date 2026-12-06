# QA test plan: Master Spec v2

Local database only. Every commercial switch stays OFF unless a check says otherwise. Restore the switches after each check.

## 1. Automated tests (PHPUnit, 44 tests)

Run only when the owner asks (project rule). From `backend/`:

```powershell
php artisan test tests/Feature/Admin tests/Feature/Public/AdDeliveryTest.php tests/Feature/Subscription/SharedSubscriptionTest.php
```

The first test takes about 90 to 115 s (database boot); the rest are fast.

| Step | File | Tests | Covers |
|---|---|---|---|
| 1, 2 | `Admin/AuditLogTest` | 5 | write logged with actor/target; reads and failed writes not; switches start OFF, change keeps before/after; secrets hidden; main admin only |
| 3 | `Admin/AdvertiserTest` | 4 | create with logo; unsafe link / unknown category refused; archive keeps row; view vs manage permission |
| 4 | `Admin/AdPlacementTest` | 3 | 7 inactive placements; edit and activation audited; validation, permissions |
| 5 | `Admin/AdCampaignTest` | 4 | lifecycle audited; full slot refused by city and period; review permission; link/date/image guards |
| 6 | `Public/AdDeliveryTest` | 4 | nothing served when off, wrong city/surface, paused; views/clicks once per visit and day; daily limit |
| 7 | `Admin/AdReportTest` | 3 | counts per day and surface; CSV + audit entry; `ads.view` needed |
| 8 | `Admin/SponsorshipTest` | 3 | create audited; hidden while switch off; period, archived, cancelled; committee cannot touch agreements |
| 9 | `Admin/CommissionRuleTest` | 6 | calculator cases; one active per area; simulation read-only; permissions |
| 10 | `Admin/FinanceTest` | 3 | only committed agreements; test vs real apart; CSV escaped and audited |
| 11 | `Subscription/SharedSubscriptionTest` | 9 | checkout refused when off; pending, paid, failed, cancelled, expired; idempotent events; bad signature |

Not covered by automated tests: steps 12 and 13 (mobile only), all web and app screens.
Known gap: `SubscriptionEnforcementTest` was not re-run after step 11.

## 2. Manual checklist: website (admin, desktop 1280 px and phone 375 px)

- [ ] Settings → «التفعيل التجاري»: 4 switches, all معطل. Turn one on, reload, it stays; the change appears in `/admin/audit` with before → after.
- [ ] `/admin/advertisers`: add with a bad link (red error), fix and save; archive asks confirmation; restore works.
- [ ] `/admin/ad-placements`: 7 cards, all off; upper price below the price gives an error; notice shown while `ads_enabled` is off.
- [ ] `/admin/campaigns`: create → submit (needs image) → approve; approving into a full slot shows «المساحة الإعلانية محجوزة»; reject asks a reason; pause/resume.
- [ ] Campaign details: «الأداء» block, per-day table, CSV export opens in Excel with Arabic text intact.
- [ ] `/admin/sponsorships`: create, overlapping period refused, cancel with confirm.
- [ ] `/admin/commissions`: create rule (inactive), activate, second active in same area refused, simulator, 30-day projection.
- [ ] `/admin/finance`: test banner, paid = 0, export; a sub-admin without `finance.export` has no export button.
- [ ] Sub-admin without any ads permission: menu items hidden, URLs return 403.
- [ ] Public home with `ads_enabled` on and one approved campaign: ad labelled «إعلان»; with it off: nothing, no empty gap.
- [ ] Pricing page: states pending / past_due / cancelled / expired show the right notice.

## 3. Manual checklist: mobile app (Android and iOS, Arabic RTL)

- [ ] Public home: ad appears only when enabled, labelled «إعلان», never on confirm or live-control screens.
- [ ] Tournament page: «برعاية» strip only when a sponsorship is active and display switch is on.
- [ ] Settings → «خطتي» card shows plan and state; nothing to buy.
- [ ] Settings → language: Arabic, English, French; every screen translates, no leftover Arabic except server messages. Switching Arabic ↔ Latin: check RTL flip, restart the app if layout stays mirrored.
- [ ] Pitch page: heart adds/removes favorite; player Settings → favorites with tabs All / Pitches / Teams / Players.
- [ ] Completed booking (manager): review card with stars and comment; sending → confirmed; offline shows failed + retry; second review refused.
- [ ] Phone width 360 px: no clipped text, touch targets 44 px or more.

## 4. Not yet checked on a device or browser

Steps 11 (app card, web pricing), 12, 13, and the web pages of steps 7, 8, 9.

## 5. Held items

Support escalation and web tournament invitations (step 13, web work).
