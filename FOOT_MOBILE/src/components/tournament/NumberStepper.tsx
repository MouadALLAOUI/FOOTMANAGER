import { Pressable, StyleSheet, View } from 'react-native';

import { buzz } from '@/components/match/Alive';
import { AppText } from '@/components/ui/AppText';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

/** A count chosen by tapping, so no keyboard and no out-of-range value. */
export function NumberStepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const button = (sign: '-' | '+', next: number, name: string) => {
    const disabled = next < min || next > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}: ${label}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          buzz();
          onChange(next);
        }}
        style={[styles.button, { backgroundColor: colors.bgMuted, opacity: disabled ? 0.4 : 1 }]}
      >
        <AppText variant="h3">{sign}</AppText>
      </Pressable>
    );
  };

  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <AppText variant="bodyBold" style={styles.flex}>
        {label}
      </AppText>
      {button('-', value - 1, t('committee.form.less'))}
      <AppText variant="h3" align="center" style={styles.value}>
        {value}
      </AppText>
      {button('+', value + 1, t('committee.form.plus'))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, padding: spacing.sm },
  button: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 36 },
  flex: { flex: 1 },
});
