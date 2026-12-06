/**
 * The owner's hero pack, all cropped the same way from the contact sheet: the artwork on the left,
 * the pack's own lettering on the right (SignatureHero washes it to sky and sets a real title there).
 * shortcut: 410px wide sources look soft on dense phones, replace with 1080px text-free files of the same names.
 */
export const HERO_ART = {
  home: { light: require('../../../assets/hero/home_wide_light.jpg'), dark: require('../../../assets/hero/home_wide_dark.jpg'), ratio: 410 / 138 },
  tournaments: { light: require('../../../assets/hero/tournaments_wide_light.jpg'), dark: require('../../../assets/hero/tournaments_wide_dark.jpg'), ratio: 410 / 114 },
  matches: { light: require('../../../assets/hero/matches_wide_light.jpg'), dark: require('../../../assets/hero/matches_wide_dark.jpg'), ratio: 410 / 98 },
  pitches: { light: require('../../../assets/hero/pitches_wide_light.jpg'), dark: require('../../../assets/hero/pitches_wide_dark.jpg'), ratio: 410 / 82 },
  teams: { light: require('../../../assets/hero/teams_wide_light.jpg'), dark: require('../../../assets/hero/teams_wide_dark.jpg'), ratio: 410 / 81 },
  players: { light: require('../../../assets/hero/players_wide_light.jpg'), dark: require('../../../assets/hero/players_wide_dark.jpg'), ratio: 410 / 85 },
  bookings: { light: require('../../../assets/hero/bookings_wide_light.jpg'), dark: require('../../../assets/hero/bookings_wide_dark.jpg'), ratio: 410 / 84 },
  news: { light: require('../../../assets/hero/news_wide_light.jpg'), dark: require('../../../assets/hero/news_wide_dark.jpg'), ratio: 410 / 90 },
  account: { light: require('../../../assets/hero/account_wide_light.jpg'), dark: require('../../../assets/hero/account_wide_dark.jpg'), ratio: 410 / 106 },
} as const;

export type HeroPage = keyof typeof HERO_ART;

/** The sky (light) and night (dark) the drawings fade into. */
export const HERO_BG = { light: '#F6FBFE', dark: '#010F11' };
