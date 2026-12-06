import { Image, type ImageSourcePropType, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { SceneName } from '@/components/art/Art';
import { ThemedArt } from '@/components/art/variants';
import { AppText } from '@/components/ui/AppText';
import { Rise } from '@/components/ui/Rise';
import { HERO_ART, HERO_BG, type HeroPage } from '@/components/ui/heroArt';
import { art } from '@/theme/colors';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

export type HeroSize = 'large' | 'medium' | 'compact';

const HEIGHT: Record<HeroSize, number> = { large: 224, medium: 176, compact: 128 };
const TITLE: Record<HeroSize, number> = { large: 30, medium: 24, compact: 20 };
/** pack heroes: shortest and tallest height, and title size, at a 400dp wide screen */
const PACK: Record<HeroSize, [number, number, number]> = { large: [150, 180, 32], medium: [124, 148, 26], compact: [104, 120, 22] };
/** the same in every size: the wave is the brand mark, only the picture above it changes */
const WAVE = 48;

/**
 * The brand wave, on a 390 x 48 field stretched to the screen's width: a thick asymmetric
 * lime swell with one white thread, then the page. Never mirrored, so it is the same in every language.
 */
function Wave({ page, accent, height = WAVE }: { page: string; accent: boolean; height?: number }): React.JSX.Element {
  return (
    <Svg width="100%" height={height} viewBox="0 0 390 48" preserveAspectRatio="none" style={styles.wave} aria-hidden>
      <Path d="M0 8 C46 -4 98 2 152 20 C222 43 300 38 390 2 V48 H0 Z" fill={art.lime} />
      {accent ? <Path d="M0 17 C48 6 98 12 150 28 C220 50 302 45 390 12" stroke="#FFFFFF" strokeWidth={2.5} fill="none" /> : null}
      <Path d="M0 29 C50 16 100 22 152 36 C224 56 306 50 390 24 V48 H0 Z" fill={page} />
    </Svg>
  );
}

/**
 * The top of a main section: artwork, Arabic title, the AJI NQSSRO wave into the page.
 * It scrolls with the content, under the app header.
 */
export function SignatureHero({
  title,
  subtitle,
  art: page,
  image,
  illustration = 'ball',
  size = 'medium',
  imageFit = 'cover',
  align = 'start',
  action,
  wave = true,
  accent = true,
  style,
}: {
  title: string;
  subtitle?: string;
  /** a section of the hero pack; it sets its own height and replaces image and illustration */
  art?: HeroPage;
  /** a real photograph or official artwork; without one the flat illustration is drawn */
  image?: ImageSourcePropType;
  illustration?: SceneName;
  size?: HeroSize;
  imageFit?: 'cover' | 'contain';
  align?: 'start' | 'center';
  action?: React.ReactNode;
  wave?: boolean;
  accent?: boolean;
  style?: ViewStyle;
}): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const screen = useWindowDimensions().width;
  const centred = align === 'center';
  if (page) {
    const source = HERO_ART[page];
    const bg = isDark ? HERO_BG.dark : HERO_BG.light;
    // one picture across the screen; its right side is washed to sky (the pack's own lettering lives there) and holds the title
    const full = Math.min(screen, 480);
    const [low, high, font] = PACK[size];
    const tall = Math.min(high, Math.max(low, Math.round(full / source.ratio)));
    const titleSize = Math.min(font, Math.round(full * font * 0.0025));
    return (
      <View style={[styles.hero, styles.packHero, { height: tall, backgroundColor: bg }, style]}>
        <Image source={isDark ? source.dark : source.light} style={styles.packImage} resizeMode="cover" accessibilityIgnoresInvertColors />
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} aria-hidden>
          <Defs>
            <LinearGradient id={`wash-${page}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0.64" stopColor={bg} stopOpacity={0} />
              <Stop offset="0.73" stopColor={bg} stopOpacity={1} />
              <Stop offset="1" stopColor={bg} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#wash-${page})`} />
        </Svg>
        {/* placed by physical side to match the artwork, whatever the language */}
        <Rise style={styles.titleArea}>
          <AppText accessibilityRole="header" numberOfLines={1} color={isDark ? colors.textOnDark : colors.charcoal} style={[styles.pageTitle, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.32) }]}>
            {title}
          </AppText>
          <View style={[styles.titleStroke, { backgroundColor: colors.primary }]} />
          {subtitle ? (
            <AppText variant="caption" numberOfLines={2} color={isDark ? colors.textOnDark : colors.charcoal} style={styles.titleSub}>
              {subtitle}
            </AppText>
          ) : null}
          {action}
        </Rise>
        {wave ? <Wave page={colors.bg} accent={accent} height={26} /> : null}
      </View>
    );
  }
  return (
    <View style={[styles.hero, { height: HEIGHT[size], backgroundColor: isDark ? colors.surface : art.paper }, style]}>
      {image ? <Image source={image} style={StyleSheet.absoluteFill} resizeMode={imageFit} /> : null}
      {!image && centred ? (
        <View style={[StyleSheet.absoluteFill, styles.faint]}>
          <ThemedArt scene={illustration} width="100%" height="100%" />
        </View>
      ) : null}
      {/* a plain row: the words take the start side, the drawing the end side, in either direction */}
      <View style={styles.row}>
        <View style={[styles.words, centred && styles.wordsCentred, !!image && [styles.onImage, { backgroundColor: colors.surface }]]}>
          <AppText accessibilityRole="header" align={centred ? 'center' : undefined} style={{ fontFamily: fontFamily.black, fontSize: TITLE[size], lineHeight: TITLE[size] * 1.5 }}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" muted align={centred ? 'center' : undefined} numberOfLines={2}>
              {subtitle}
            </AppText>
          ) : null}
          {action}
        </View>
        {!image && !centred ? (
          <View style={styles.art}>
            <ThemedArt scene={illustration} width="100%" height="100%" />
          </View>
        ) : null}
      </View>
      {wave ? <Wave page={colors.bg} accent={accent} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden' },
  packHero: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  // explicit size: the picture is 410px wide in the file, and must still cover the whole hero
  packImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  // stretch, not flex-end: in this RTL layout flex-end pushes the words to the left of their area
  titleArea: { position: 'absolute', top: '9%', right: spacing.md, width: '40%', alignItems: 'stretch', gap: spacing.xs },
  pageTitle: { fontFamily: fontFamily.black, textAlign: 'right' },
  titleStroke: { width: 56, height: 4, borderRadius: radius.full, alignSelf: 'flex-start' },
  titleSub: { textAlign: 'right' },
  // the bottom padding is the room the wave takes
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: WAVE / 2 },
  art: { flex: 1, alignSelf: 'stretch' },
  faint: { bottom: WAVE / 2, opacity: 0.2 },
  words: { flexShrink: 1, maxWidth: '58%', gap: spacing.xs },
  wordsCentred: { flex: 1, maxWidth: '100%' },
  onImage: { borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  wave: { position: 'absolute', bottom: -1, left: 0 },
});
