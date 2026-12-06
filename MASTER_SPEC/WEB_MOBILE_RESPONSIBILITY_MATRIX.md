# Web / mobile responsibility matrix

W = website (`simpleFrontend`) · M = app (`FOOT_MOBILE`) · S = shared API, same rules · — = not there
State: ✅ in place · 🟡 partial · ❌ to build

| Function | Owner | Web | App | API |
|---|---|---|---|---|
| Account approval, users, roles, sub-admins | W | ✅ | 🟡 (an `(admin)` group exists; light only) | ✅ |
| Platform settings and commercial switches | W | ✅ (2 switches) | — | 🟡 |
| Admin audit log | W | ❌ | — | ❌ |
| Advertisers, placements, campaigns, review | W | ❌ | — | ❌ |
| Showing ads in approved slots | S | 🟡 (one home text ad) | ❌ | ❌ |
| Impressions / clicks | S | ❌ | ❌ | ❌ |
| Sponsorship catalogue across tournaments | W | ❌ | — | ❌ |
| Tournament sponsors on the tournament page | S | ✅ | ❌ | ✅ |
| Subscription plans and prices | W | ✅ | — | ✅ |
| My subscription (plan, dates, status) | S | 🟡 | ❌ | ✅ |
| Buying or renewing a subscription (OFF, sandbox) | S | ❌ | ❌ | ❌ |
| Commission rules + simulation | W | ❌ | — | ❌ |
| Finance (test) and reports, export log | W | ❌ | — | ❌ |
| Complaints, moderation, support | W | 🟡 | — (report button only) | 🟡 |
| Advanced tournament setup (rules, groups, content, export) | W | ✅ | 🟡 (create/edit kept light) | ✅ |
| Live match recording, results, events | S | ✅ | ✅ | ✅ |
| Tournament invitations, tracking | S | ❌ (web) | ✅ | ✅ |
| Asking to join a tournament (places left) | S | ✅ (`tournaments/join`) | ✅ | ✅ |
| Player call-ups (manager → players) | S | 🟡 (`manager/recruitment`) | ✅ | ✅ |
| Team, players, matches, results | S | ✅ | ✅ | ✅ |
| Pitch bookings (owner) | S | ✅ | ✅ | ✅ |
| Notifications inbox + push | S | ✅ | ✅ | ✅ |
| Language FR/EN/AR | S | ✅ | ❌ | — |
| Player favorites | M | — | ❌ | ✅ (`favorites`) |
