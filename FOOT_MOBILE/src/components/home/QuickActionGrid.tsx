import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { CircleDot, Landmark, Newspaper, Radio, Trophy, User, type LucideIcon } from '@/components/icons';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';
import { AppText } from '@/components/ui/AppText';
import { Rise } from '@/components/ui/Rise';
import { fontFamily } from '@/theme/fonts';
import { layout } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type Route = '/(public)/tournaments' | '/(public)/challenges' | '/(public)/stadiums' | '/(public)/live' | '/(public)/news' | '/(public)/profile';

// only screens the visitor's app really has
const ACTIONS: { title: string; route: Route; Icon: LucideIcon }[] = [
  { title: 'البطولات', route: '/(public)/tournaments', Icon: Trophy },
  { title: 'التحديات', route: '/(public)/challenges', Icon: CircleDot },
  { title: 'الملاعب', route: '/(public)/stadiums', Icon: Landmark },
  { title: 'مباشر', route: '/(public)/live', Icon: Radio },
  { title: 'الأخبار', route: '/(public)/news', Icon: Newspaper },
  { title: 'حسابي', route: '/(public)/profile', Icon: User },
];

/** The small lime swell at the foot of each card: the hero's wave, quietly. */
export function CardWave({ color }: { color: string }): React.JSX.Element {
  return (
    <Svg width="100%" height={18} viewBox="0 0 120 18" preserveAspectRatio="none" style={styles.wave} aria-hidden>
      <Path d="M0 14 C34 18 70 14 120 2 V18 H0 Z" fill={color} opacity={0.28} />
      <Path d="M0 14 C34 18 70 14 120 2" stroke={color} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}

export function QuickActionGrid(): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const ink = isDark ? colors.primary : colors.text;
  return (
    <View style={styles.container}>
      <SectionTitleBanner title={tr('شنو باغي دير؟')} />
      <View style={styles.grid}>
        {ACTIONS.map(({ title, route, Icon }, i) => (
          <Rise key={route} delay={i * 45} style={styles.cell}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() => router.push(route as never)}
            style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && styles.pressed]}
          >
            <Icon size={30} color={ink} />
            <AppText numberOfLines={1} style={[styles.label, { color: colors.text }]}>
              {title}
            </AppText>
            <CardWave color={colors.primary} />
          </Pressable>
          </Rise>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: layout.screenPadding, marginTop: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // three to a row: a third less the gaps, then grow to fill
  cell: { width: '30%', flexGrow: 1 },
  card: {
    flexGrow: 1,
    minHeight: 96,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  label: { fontFamily: fontFamily.bold, fontSize: 14, lineHeight: 20 },
  wave: { position: 'absolute', bottom: 0, left: 0 },
});
