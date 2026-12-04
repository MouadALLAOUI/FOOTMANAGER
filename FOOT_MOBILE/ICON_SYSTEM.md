# AJI NQSSRO icon system (Hybrid Flat Vector)

## Architecture (`src/components/icons/`)

| File | Role |
|---|---|
| `index.ts` | The only import path for icons. Re-exports lucide utility icons; AJI glyphs override the football names. |
| `glyphs.tsx` | Custom `react-native-svg` glyphs: 24 grid, 2px rounded stroke, flat solid shapes, one colour. |
| `registry.ts` | Semantic names (`ICONS`, `IconName`). |
| `AjiIcon.tsx` | `<AjiIcon name size color state accessibilityLabel />`; states default / active / disabled. |

Active state of `AjiIcon` is charcoal on a lime tile, because lime strokes are unreadable on light surfaces.
The bottom bar keeps its own selected styling; Home also fills when selected; tabs locked for a pending manager are dimmed and still explain why when pressed.

## Inventory

| Family | Names (custom glyph unless marked *lucide*) |
|---|---|
| Navigation | home, pitches, bookings; *search, profile, notifications* |
| Football | matches, live, results, standings, statistics; *fixtures* |
| Teams | team, players, squad, profile, ranking; *transfers* |
| Tournaments | tournaments, trophy, knockout, committee; *groups, organizer* |
| Communication | *news, messages, chat, discussions, announcements, share* |
| Pitch management | reservations; *details, availability, calendar, facilities* |
| Administration | *dashboard, settings, users, permissions, reports, verification, approved* |
| States | *unavailable* |

Drop-in overrides of lucide names: `Home, Trophy, Users, Shirt, Landmark, CircleDot, Radio, BarChart3, CalendarCheck`.
All other utility icons (arrows, check, close, eye, edit, trash...) are lucide, which is the same 24 grid and rounded stroke.

## Migration

- Done: all screens and components import from `@/components/icons` (93 files). No other icon library is installed or used.
- Done: emoji used as icons replaced in squad filters and pills, add-player positions, approvals sections, empty states, match event buttons, match status badges.

## Remaining gaps

- Emoji left on purpose: inside share messages, notification and alert titles, the dev preview tool, the Moroccan flag.
- Inline SVG left: pitch-tactics and chart drawings in `add-player.tsx`, `SquadMemberDetailScreen.tsx`, `manager-onboarding.tsx`, the squad jersey with number, illustrations, and the official logo (never to be replaced).
- Registry names that no screen uses yet are there for new screens.
- Not verified: Android emulator or device rendering; most custom glyphs were not visually reviewed inside the app (tab bar and booking page were); sizes 20/24/32/40 rely on the vector grid; dark mode seen only on the booking page.
