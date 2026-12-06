# Screen inventory

## Mobile app (`FOOT_MOBILE/app`): routes found

| Group | Screens |
|---|---|
| (auth) | index, register, account-type, manager-auth, manager-onboarding, terrain-onboarding, stadium-setup, forgot/reset-password, account-pending/rejected/blocked, add-booking |
| (public) | home, onboarding, profile, tournaments (list, detail, bracket, matches, match/[matchId], team/[teamId]), live (list, [id]), news (list, [tournamentId]/[newsId]), challenges (list, [id], created/[id]), stadiums (list, [id], [id]/book), book-match, booking-confirm |
| (player) | home, profile, settings, notifications, applications, invitations/[id], matches (list, [id]), bookings (list, [id]), team |
| (manager) | home, profile, settings, notifications, team (index, [id], add-player), team-setup, matches (list, [id], create), bookings (list, [id]), terrain (list, [id]), invitations (index, new, match/[id], tournament/[id]) |
| (terrain) | home, profile, settings, setup, notifications, fields (list, [id]), bookings (list, [id]) |
| (committee) | home, profile, settings, notifications, tournaments (list, [id], new, edit, match, squad, invitations) |
| (admin) | home, approvals, users, notifications, profile, settings |

Missing compared with the spec (§4): player favorites · language picker · "my subscription" · sponsors on the tournament page · ad slots (home, tournament) · help.

## Website (`simpleFrontend/src/pages`)

| Area | Pages |
|---|---|
| Public | landing (incl. `commercialAd`), about, contact, faq, help, pricing, privacy, terms, tournaments (list, detail, join), matches (live, leaderboard, details, invite), teams, players, fields |
| Admin | overview, analytics, managers, players, committees, owners, teams, requests, moderation, messages, notifications, activity (social feed), cities, facilities, presets, plans (forms, features, pricing, discounts, switch), settings, sub-admins, profile |
| Manager | overview, team, players, recruitment, matches, live, formation, bookings, tournaments, feed, analytics, notifications, settings, profile |
| Committee | overview, workspace, tournaments (setup, content incl. sponsors, export PDF), notifications, settings, profile |
| Terrain | overview, terrains, calendar, bookings, cancellations, closures, analytics, notifications, settings, profile |
| Player | hub, overview, team, matches, match-detail, applications, requests, feed, notifications, settings, profile, onboarding, register |

Missing compared with the spec (§3): advertisers · placements · campaigns (list, create, preview, review) · sponsorships catalogue · commissions + simulation · finance (test) · campaign reports · admin audit log · tournament invitations on the web (the API exists).
