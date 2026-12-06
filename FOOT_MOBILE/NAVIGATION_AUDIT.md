# Navigation audit

## Static checks (all screens)
- Navigation targets that match no screen: none.
- Buttons with no press handler: none (three scan hits are inside `Link asChild` or the menu drawer).

## Checked in the web preview (Arabic, about 375dp wide, local data)
Some of these were checked before the latest spacing changes.
Launch and onboarding, home, pitches list, pitch detail, booking date step, old booking route redirect, profile,
tournaments, tournament detail, matches, bracket, team page, match detail, challenges, missing challenge,
news (empty), live (empty), forgot password, account type.

## Not checked
Real Android device, 360 / 390 / 430dp, French, English, dark mode, every signed-in role, sign-in and registration
submit, booking confirmation, challenge accept, share and contact links.

## Sign-in and registration
Checked: role choice, registration field errors, link to sign-in, wrong password (401 shown), seed account accepted
by the server (200), old manager link, pending screen. The web preview cannot store a login token, so the redirect
after sign-in and every signed-in screen need a phone. Not submitted: new account creation, password reset.

## Screens with no entry point found
- Role settings screens (admin, committee, manager, player, terrain): hidden tabs, nothing links to them.
- `/(admin)/notifications`, `/(player)/notifications`: no bell or row found.
- `/(auth)/manager-onboarding`, `/(terrain)/setup`: nothing links to them.
- `/(auth)/reset-password`: expected to open from the email link (not tested).

## Graph (links written in screen code; bottom bar and header menu not drawn)
```mermaid
flowchart LR
  n10["/(auth)/add-booking"] --> n79["/(terrain)"]
  n11["/(auth)/forgot-password"] --> n12["/(auth)"]
  n12["/(auth)"] --> n11["/(auth)/forgot-password"]
  n12["/(auth)"] --> n64["/(public)/preview"]
  n12["/(auth)"] --> n9["/(auth)/account-type"]
  n13["/(auth)/manager-auth"] --> n11["/(auth)/forgot-password"]
  n13["/(auth)/manager-auth"] --> n7["/(auth)/account-pending"]
  n14["/(auth)/manager-onboarding"] --> n15["/(auth)/register"]
  n14["/(auth)/manager-onboarding"] --> n9["/(auth)/account-type"]
  n15["/(auth)/register"] --> n12["/(auth)"]
  n15["/(auth)/register"] --> n13["/(auth)/manager-auth"]
  n15["/(auth)/register"] --> n22["/(auth)/terrain-onboarding"]
  n15["/(auth)/register"] --> n9["/(auth)/account-type"]
  n16["/(auth)/reset-password"] --> n11["/(auth)/forgot-password"]
  n16["/(auth)/reset-password"] --> n12["/(auth)"]
  n17["/(auth)/stadium-setup"] --> n10["/(auth)/add-booking"]
  n17["/(auth)/stadium-setup"] --> n79["/(terrain)"]
  n18["/(auth)/team-setup-step2"] --> n19["/(auth)/team-setup-step3"]
  n19["/(auth)/team-setup-step3"] --> n20["/(auth)/team-setup-step4"]
  n1["/(admin)"] --> n0["/(admin)/approvals"]
  n1["/(admin)"] --> n3["/(admin)/profile"]
  n1["/(admin)"] --> n5["/(admin)/users"]
  n20["/(auth)/team-setup-step4"] --> n18["/(auth)/team-setup-step2"]
  n20["/(auth)/team-setup-step4"] --> n19["/(auth)/team-setup-step3"]
  n20["/(auth)/team-setup-step4"] --> n21["/(auth)/team-setup"]
  n20["/(auth)/team-setup-step4"] --> n31["/(manager)"]
  n21["/(auth)/team-setup"] --> n18["/(auth)/team-setup-step2"]
  n22["/(auth)/terrain-onboarding"] --> n17["/(auth)/stadium-setup"]
  n22["/(auth)/terrain-onboarding"] --> n79["/(terrain)"]
  n23["/(committee)"] --> n24["/(committee)/notifications"]
  n23["/(committee)"] --> n28["/(committee)/tournaments"]
  n25["/(committee)/profile"] --> n11["/(auth)/forgot-password"]
  n28["/(committee)/tournaments"] --> n27["/(committee)/tournaments/[id]"]
  n30["/(manager)/bookings"] --> n29["/(manager)/bookings/[id]"]
  n31["/(manager)"] --> n34["/(manager)/matches"]
  n31["/(manager)"] --> n35["/(manager)/notifications"]
  n31["/(manager)"] --> n36["/(manager)/profile"]
  n31["/(manager)"] --> n40["/(manager)/team"]
  n31["/(manager)"] --> n68["/(public)/stadiums"]
  n31["/(manager)"] --> n74["/(public)/tournaments"]
  n34["/(manager)/matches"] --> n32["/(manager)/matches/[id]"]
  n36["/(manager)/profile"] --> n11["/(auth)/forgot-password"]
  n38["/(manager)/team/[id]"] --> n31["/(manager)"]
  n38["/(manager)/team/[id]"] --> n34["/(manager)/matches"]
  n38["/(manager)/team/[id]"] --> n35["/(manager)/notifications"]
  n38["/(manager)/team/[id]"] --> n36["/(manager)/profile"]
  n38["/(manager)/team/[id]"] --> n40["/(manager)/team"]
  n38["/(manager)/team/[id]"] --> n74["/(public)/tournaments"]
  n3["/(admin)/profile"] --> n11["/(auth)/forgot-password"]
  n40["/(manager)/team"] --> n38["/(manager)/team/[id]"]
  n41["/(manager)/terrain/[id]"] --> n30["/(manager)/bookings"]
  n42["/(manager)/terrain"] --> n41["/(manager)/terrain/[id]"]
  n45["/(player)/bookings"] --> n44["/(player)/bookings/[id]"]
  n46["/(player)"] --> n43["/(player)/applications"]
  n46["/(player)"] --> n45["/(player)/bookings"]
  n46["/(player)"] --> n48["/(player)/matches"]
  n46["/(player)"] --> n50["/(player)/profile"]
  n46["/(player)"] --> n52["/(player)/team"]
  n48["/(player)/matches"] --> n47["/(player)/matches/[id]"]
  n50["/(player)/profile"] --> n11["/(auth)/forgot-password"]
  n52["/(player)/team"] --> n43["/(player)/applications"]
  n53["/(public)/book-match"] --> n68["/(public)/stadiums"]
  n54["/(public)/booking-confirm"] --> n68["/(public)/stadiums"]
  n55["/(public)/challenges/[id]"] --> n12["/(auth)"]
  n55["/(public)/challenges/[id]"] --> n34["/(manager)/matches"]
  n55["/(public)/challenges/[id]"] --> n57["/(public)/challenges"]
  n56["/(public)/challenges/created/[id]"] --> n57["/(public)/challenges"]
  n57["/(public)/challenges"] --> n32["/(manager)/matches/[id]"]
  n57["/(public)/challenges"] --> n55["/(public)/challenges/[id]"]
  n58["/(public)"] --> n55["/(public)/challenges/[id]"]
  n58["/(public)"] --> n57["/(public)/challenges"]
  n58["/(public)"] --> n59["/(public)/live/[id]"]
  n58["/(public)"] --> n60["/(public)/live"]
  n58["/(public)"] --> n62["/(public)/news"]
  n58["/(public)"] --> n68["/(public)/stadiums"]
  n58["/(public)"] --> n73["/(public)/tournaments/[id]"]
  n58["/(public)"] --> n74["/(public)/tournaments"]
  n60["/(public)/live"] --> n59["/(public)/live/[id]"]
  n62["/(public)/news"] --> n61["/(public)/news/[tournamentId]/[newsId]"]
  n65["/(public)/profile"] --> n12["/(auth)"]
  n65["/(public)/profile"] --> n15["/(auth)/register"]
  n66["/(public)/stadiums/[id]/book"] --> n12["/(auth)"]
  n66["/(public)/stadiums/[id]/book"] --> n68["/(public)/stadiums"]
  n67["/(public)/stadiums/[id]"] --> n66["/(public)/stadiums/[id]/book"]
  n70["/(public)/tournaments/[id]/match/[matchId]"] --> n73["/(public)/tournaments/[id]"]
  n71["/(public)/tournaments/[id]/matches"] --> n70["/(public)/tournaments/[id]/match/[matchId]"]
  n72["/(public)/tournaments/[id]/team/[teamId]"] --> n71["/(public)/tournaments/[id]/matches"]
  n73["/(public)/tournaments/[id]"] --> n69["/(public)/tournaments/[id]/bracket"]
  n73["/(public)/tournaments/[id]"] --> n70["/(public)/tournaments/[id]/match/[matchId]"]
  n73["/(public)/tournaments/[id]"] --> n71["/(public)/tournaments/[id]/matches"]
  n73["/(public)/tournaments/[id]"] --> n72["/(public)/tournaments/[id]/team/[teamId]"]
  n74["/(public)/tournaments"] --> n70["/(public)/tournaments/[id]/match/[matchId]"]
  n74["/(public)/tournaments"] --> n73["/(public)/tournaments/[id]"]
  n76["/(terrain)/bookings"] --> n75["/(terrain)/bookings/[id]"]
  n78["/(terrain)/fields"] --> n77["/(terrain)/fields/[id]"]
  n79["/(terrain)"] --> n76["/(terrain)/bookings"]
  n79["/(terrain)"] --> n78["/(terrain)/fields"]
  n79["/(terrain)"] --> n80["/(terrain)/notifications"]
  n7["/(auth)/account-pending"] --> n31["/(manager)"]
  n81["/(terrain)/profile"] --> n11["/(auth)/forgot-password"]
  n84["/"] --> n58["/(public)"]
  n84["/"] --> n63["/(public)/onboarding"]
  n84["/"] --> n6["/(auth)/account-blocked"]
  n84["/"] --> n7["/(auth)/account-pending"]
  n84["/"] --> n8["/(auth)/account-rejected"]
  n9["/(auth)/account-type"] --> n15["/(auth)/register"]
```

## 2026-12-04: booking merged into pitch page

`/(public)/stadiums/[id]` now books directly (to `/(auth)` for guests, to `/(manager)/bookings` after a request).
`/(public)/stadiums/[id]/book` only redirects back to it. The graph above predates this change.
## Home quick actions (visitor)
البطولات → /(public)/tournaments, التحديات → /(public)/challenges, الملاعب → /(public)/stadiums, مباشر → /(public)/live, الأخبار → /(public)/news, حسابي → /(public)/profile. Booking card → /(public)/stadiums.

## Open: manager tabs that leave the manager shell (found 2026-12-05, not changed)
- The manager bar's "البطولات" goes to `/(public)/tournaments` by design, and "حسابي" goes to `/(manager)/profile`. Both URLs are `/tournaments` and `/profile` on the web, so the visitor shell answers: the manager then sees the visitor's five tabs (الرئيسية, الملاعب, التحديات, البطولات, حسابي) and the visitor account page with the manager's name.
- Fix to decide with the owner: give the manager its own tournaments screen inside `(manager)`, or rename the manager profile route so it does not clash with `/(public)/profile`.
