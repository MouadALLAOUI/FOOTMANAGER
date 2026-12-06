import { fontFamily } from './fonts';

// Cairo is loaded once in app/_layout.tsx. Each preset selects a Cairo face by family name.
export const typography = {
  h1: { fontSize: 32, fontFamily: fontFamily.extrabold, lineHeight: 40 },
  h2: { fontSize: 24, fontFamily: fontFamily.bold, lineHeight: 32 },
  h3: { fontSize: 20, fontFamily: fontFamily.bold, lineHeight: 26 },
  body: { fontSize: 16, fontFamily: fontFamily.regular, lineHeight: 24 },
  bodyBold: { fontSize: 16, fontFamily: fontFamily.semibold, lineHeight: 24 },
  label: { fontSize: 14, fontFamily: fontFamily.semibold, lineHeight: 20, letterSpacing: 0.2 },
  caption: { fontSize: 12, fontFamily: fontFamily.regular, lineHeight: 16 },
  captionBold: { fontSize: 12, fontFamily: fontFamily.semibold, lineHeight: 16 },
  small: { fontSize: 11, fontFamily: fontFamily.regular, lineHeight: 14 },

  // Scale names from the master spec (section 03C). Each maps to an existing Cairo face.
  display: { fontSize: 28, fontFamily: fontFamily.black, lineHeight: 36 },
  sectionTitle: { fontSize: 18, fontFamily: fontFamily.black, lineHeight: 24 },
  button: { fontSize: 15, fontFamily: fontFamily.extrabold, lineHeight: 22 },
  smallMeta: { fontSize: 11, fontFamily: fontFamily.semibold, lineHeight: 14 },

  // AJI NQSSRO High-Contrast Arabic Typography Presets
  arabicHero: { fontSize: 28, fontFamily: fontFamily.black, lineHeight: 36 },
  arabicSectionTitle: { fontSize: 20, fontFamily: fontFamily.black, lineHeight: 28 },
  arabicCardTitle: { fontSize: 18, fontFamily: fontFamily.black, lineHeight: 24 },
  arabicBodyBold: { fontSize: 15, fontFamily: fontFamily.extrabold, lineHeight: 22 },
  arabicLabelBold: { fontSize: 14, fontFamily: fontFamily.extrabold, lineHeight: 20 },
  arabicPillBold: { fontSize: 13, fontFamily: fontFamily.extrabold, lineHeight: 18 },
} as const;

export type TextVariant = keyof typeof typography;
