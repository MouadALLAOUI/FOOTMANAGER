import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { LucideIcon } from '@/components/icons';

import { CardWave } from '@/components/home/QuickActionGrid';
import { Rise } from '@/components/ui/Rise';
import { useTheme } from '@/theme/ThemeProvider';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing } from '@/theme/spacing';

export interface QuickAction {
  key: string;
  labelKey: string;
  fallback: string;
  Icon: LucideIcon;
  href: string;
  primary?: boolean;
}

interface Props {
  actions: QuickAction[];
}

export function QuickActions({ actions }: Props): React.JSX.Element {
  const { colors, isDark } = useTheme();
  // four fit two by two; otherwise three to a row, as on the home page
  const width = actions.length === 4 ? '46%' : '30%';
  const { t } = useI18n();
  const router = useRouter();

  return (
    <View style={styles.grid}>
      {actions.map((a, i) => (
        <Rise key={a.key} delay={i * 45} style={[styles.cell, { width }]}>
        <Pressable
          onPress={() => router.push(a.href as any)}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: a.primary ? colors.primary : colors.surface,
              borderColor: a.primary ? colors.primary : colors.border,
            },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t(a.labelKey, a.fallback)}
        >
          <a.Icon size={28} color={a.primary ? colors.textOnPrimary : isDark ? colors.primary : colors.text} />
          <Text style={[styles.label, { color: a.primary ? colors.textOnPrimary : colors.text }]}>{t(a.labelKey, a.fallback)}</Text>
          {a.primary ? null : <CardWave color={colors.primary} />}
        </Pressable>
        </Rise>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { flexGrow: 1 },
  card: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    paddingBottom: 18,
    paddingHorizontal: spacing.sm,
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 96,
    overflow: 'hidden',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  label: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'center' },
});
