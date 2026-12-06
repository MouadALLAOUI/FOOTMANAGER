import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, Trophy, Users, type LucideIcon } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Wordmark } from '@/components/ui/Wordmark';
import { useI18n } from '@/i18n/I18nProvider';
import { APP_NAME } from '@/lib';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/spacing';
import { markOnboardingSeen } from '@/services/onboarding';
import { tr } from '@/i18n/tr';

// Brand assets from the approved design package: the mascot is used as-is (never recoloured or redrawn).
const MASCOT = require('../../assets/brand/aji-mascot.jpg');

interface Highlight {
  key: string;
  label: string;
  icon: LucideIcon;
}

const HIGHLIGHTS: Highlight[] = [
  { key: 'friends', label: 'أصدقاء جدد', icon: Users },
  { key: 'live', label: 'مباريات حية', icon: Trophy },
  { key: 'teams', label: 'كل الفرق', icon: BarChart3 },
];

// Splash of the guest journey: shown once on first launch, then the landing page.
export default function OnboardingScreen(): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Skipping, starting, or choosing a sign-up path all mark the splash as seen.
  const finish = (next: '/(public)' | '/(auth)/account-type') => {
    markOnboardingSeen();
    router.replace(next as never);
  };

  return (
    <Screen padded={false}>
      {/* No global header here, so this screen clears the status bar itself. */}
      <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => finish('/(public)')}
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.skip', 'تخطى')}
            hitSlop={12}
            style={styles.skipButton}
          >
            <Text style={[styles.skipText, { color: colors.textMuted }]}>{t('onboarding.skip', 'تخطى')}</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.hero} showsVerticalScrollIndicator={false}>
          <View style={[styles.mascotFrame, { borderColor: colors.border }]}>
            <Image
              source={MASCOT}
              style={styles.mascot}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
              accessibilityLabel={APP_NAME}
            />
          </View>

          <Wordmark size={32} />

          <Text style={[styles.tagline, { color: colors.text }]}>{tr(tr('الكرة تجمعنا'))}</Text>

          <View style={styles.highlights}>
            {HIGHLIGHTS.map(({ key, label, icon: Icon }) => (
              <View key={key} style={styles.highlight}>
                <View style={[styles.highlightIcon, { backgroundColor: colors.bgMuted }]}>
                  <Icon size={22} color={colors.text} />
                </View>
                <Text style={[styles.highlightLabel, { color: colors.textMuted }]}>{label}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.subline, { color: colors.textMuted }]}>
            {tr('عيش شغف الكرة المغربية مع مجتمع واحد')}
          </Text>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={tr('ابدأ دابا')}
            onPress={() => finish('/(public)')}
            size="lg"
            fullWidth
          />

          <View style={styles.orRow}>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.orText, { color: colors.textMuted }]}>{tr(tr('أو'))}</Text>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            title={tr('تسجيل بالرقم الهاتفي')}
            onPress={() => finish('/(auth)/account-type')}
            variant="outline"
            size="lg"
            fullWidth
          />
          <Text style={[styles.smsNote, { color: colors.textSubtle }]}>{tr(tr('سنرسل لك رمز التحقق عبر SMS'))}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: spacing.lg,
  },
  topBar: {
    height: 44,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  skipButton: {
    padding: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
  },
  hero: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  mascotFrame: {
    width: 188,
    height: 244,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascot: {
    width: 176,
    height: 234,
  },
  tagline: {
    fontSize: 22,
    fontFamily: fontFamily.black,
    textAlign: 'center',
  },
  highlights: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  highlight: {
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 84,
  },
  highlightIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightLabel: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
  },
  subline: {
    fontSize: 14,
    fontFamily: fontFamily.regular,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
  },
  smsNote: {
    fontSize: 12,
    fontFamily: fontFamily.regular,
    textAlign: 'center',
  },
});
