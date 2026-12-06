# AJI NQSSRO asset library

## Rules
- Real first: team logos, tournament covers, player and pitch photos are shown untouched. An illustration only stands where there is none.
- Never a generated person, an invented pitch photograph or an invented tournament identity.
- Illustrations are flat vector: lime `#A8FF24`, charcoal `#101418`, off-white `#F0F2ED`, slate `#68737C`. No gradients, no text inside the drawing.
- Draw on 320x240, subject inside the middle 320x180.

## Components
| Use | Component |
|---|---|
| One drawing in fixed colours | `components/art/Art.tsx` `<Art scene ink />` |
| Drawing that follows light/dark | `<ThemedArt scene />` |
| Tournament picture | `<TournamentCover id cover logo />` |
| Top of a main section | `components/ui/SignatureHero.tsx` |

## Scenes
- Tournament covers (picked per id by `utils/cover.ts`): `trophy`, `pitch`, `stadium`, `kick`, `goal`, `ball`
- Empty states: `emptyGoal`, `emptyCalendar`, `emptyTrophy`, `emptyTeam`, `news`
- Onboarding: `onboardingTeam`, `onboardingBooking`, `onboardingLeagues`
- Missing photo: `noPhotoPitch`, `noPhotoPlayer`
- Scoreboard backdrop: `scorePitch` (light lines; crests and score stay separate components above it)

## Signature Hero
One wave (SVG inside the component, 48 high, never mirrored) for every size; do not draw another.

| Size | Height | Sections |
|---|---|---|
| large | 224 | Home, Tournaments, discovery |
| medium | 176 | Matches, Pitches, Teams, Players, News |
| compact | 128 | Bookings, Profile, management pages |
| none | | forms, dialogs, detail and live-control pages |

Applied on every main section (owner approved the homepage); see REDESIGN_PROGRESS.md, "Phase 3".

## Hero pack (`assets/hero/`)
`<page>_wide_<light|dark>.jpg` (light cropped from the sheet at x 60, width 410; dark at x 571, width 398; the right side, from 64% to 73% of the width, is faded into the sky colour inside the file so the pack's own lettering and house icon never show, whatever the device) for home, tournaments, matches, pitches, teams, players, bookings, news, account; mapped in `src/components/ui/heroArt.ts`.
Supplied by the owner as reference quality (about 410px wide). Replace with 1080px text-free files under the same names, then update the ratios.
