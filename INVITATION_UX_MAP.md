# Invitation screens (FOOT_MOBILE)

| Who | Entry | Screen | Route |
|---|---|---|---|
| Manager | home services row "الدعوات" | incoming (tournaments) and outgoing (players) tabs, filters, tournament-invitations switch | `(manager)/invitations` |
| Manager | home "دعوة لاعبين", match detail "دعوة لاعبين", outgoing tab | call-up: pick a match, then city, position, favorites, search; multi-select; private note; send | `(manager)/invitations/new?matchId=` |
| Manager | match detail "متابعة الدعوات", after sending | tracking: counts, state chips, remind, cancel | `(manager)/invitations/match/[id]` |
| Manager | notification, incoming list | tournament invitation: show interest or decline; then register as a separate step | `(manager)/invitations/tournament/[id]` |
| Player | notification, invite card "تفاصيل الدعوة" | call-up detail: match, note, deadline, accept, decline | `(player)/invitations/[id]` |
| Committee | tournament detail "دعوة الفرق" (draft or open) | invite tab (city, search, favorites, not invited) and track tab (counts, registration status, remind, cancel) | `(committee)/tournaments/invitations?id=` |

Wording rules: accepting a tournament invitation is "أبدي اهتمامي بالمشاركة", and the screen says registration is a separate step. Every send, cancel, decline and register asks for confirmation first. Rows and buttons are 44 px or larger, and the layout is RTL in Cairo with lime and charcoal.
