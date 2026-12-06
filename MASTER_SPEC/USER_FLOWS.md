# Main user flows (as they work today; ✱ = to build)

**Player.** Opens the app → home (next matches, invitations to answer) → a notification "call-up" → the invitation (match, note, deadline) → accept (joins the match) or decline (the manager is told) → match detail → live score.

**Manager.**
- Call-ups: home → "دعوة لاعبين" → pick a match → city players (filters, favorites) → private note → send → tracking (waiting / viewed / accepted / declined / expired, remind, cancel).
- Tournaments: a tournament page with free places → "طلب المشاركة" → pending → organizer decision (notification).
- A tournament invitation: notification → "أبدي اهتمامي" → a separate "تسجيل الفريق" step.

**Pitch owner.** Home (today's bookings, pending) → booking → accept / reject → the manager is notified. Slots and closures are managed on the web or in the app.

**Organizer / committee.**
- Creates and sets up a tournament on the web → opens registration → invites teams (app) → reviews join requests → draw → records matches live (app) → results and standings → PDF export (web).

**Admin (web).**
- Approves accounts → manages plans and switches → moderates reports.
- ✱ Advertiser → placement → campaign → review → schedule → (only after launch) display → impressions and clicks report.
- ✱ Sponsorship → tournament → period → shown on the tournament page (web + app).

**Subscription (✱, sandbox only).** The app or the web asks the server to start checkout → the provider → a verified webhook (idempotent) → the server sets the subscription `active` → both clients read the same record → expiry, cancel, past_due reflected on both.
