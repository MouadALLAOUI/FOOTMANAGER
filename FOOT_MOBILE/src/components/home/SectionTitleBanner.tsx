import { Pressable, StyleSheet, View } from 'react-native';

import type { LucideIcon } from '@/components/icons';
import { AppText } from '@/components/ui/AppText';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

/** The thin head of a home section: icon, title, a short lime stroke and an optional "see all". */
export function SectionTitleBanner({
  title,
  Icon,
  onSeeAll,
}: {
  title: string;
  Icon?: LucideIcon;
  onSeeAll?: () => void;
}): React.JSX.Element {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.row}>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: colors.primaryMuted }]}>
          <Icon size={18} color={isDark ? colors.primary : colors.text} />
        </View>
      ) : null}
      <View style={styles.words}>
        <AppText accessibilityRole="header" numberOfLines={1} style={Icon ? styles.title : styles.bigTitle}>
          {title}
        </AppText>
        <View style={[styles.stroke, { backgroundColor: colors.primary }]} />
      </View>
      {onSeeAll ? (
        <Pressable accessibilityRole="button" accessibilityLabel={tr('عرض الكل: {0}', [title])} onPress={onSeeAll} style={styles.all}>
          <AppText variant="captionBold" muted>
            {tr('عرض الكل')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, marginBottom: 12 },
  icon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, alignItems: 'flex-start' },
  title: { fontFamily: fontFamily.black, fontSize: 18, lineHeight: 28 },
  bigTitle: { fontFamily: fontFamily.black, fontSize: 21, lineHeight: 30 },
  stroke: { width: 32, height: 3, borderRadius: radius.full },
  all: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
});
