# Commercial activation guide

All monetisation is **OFF**. Only the main admin (or a sub-admin with `settings.manage`) can change a switch, from the website: Settings → "التفعيل التجاري". Every change is recorded in Admin → Audit log (who, when, before → after).

| Switch | Effect when OFF (now) | When ON |
|---|---|---|
| `subscriptions_enabled` (group features, existing) | every feature free for everyone | plan limits and features are enforced on the server |
| `commercial_ad_enabled` (announcement, existing) | the home text ad is hidden | the simple home text ad is shown |
| `ads_enabled` | no campaign is served on the web or in the app | approved, scheduled campaigns are served in their placements (step 6) |
| `sponsorships_display_enabled` | sponsorships stay in the admin only | commercial sponsorships are shown on tournament pages (step 8) |
| `commissions_enabled` | commission rules are simulation only | commissions accrue (after tests + owner approval) |
| `payments_enabled` | no real charge is ever created | the payment provider is used (needs a separate decision, provider and security tests) |

The switches are independent: turning one on never touches the others or the free features. Do not enable any switch in production before the owner approves.
