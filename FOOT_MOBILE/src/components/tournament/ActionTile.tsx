import { Pressable, StyleSheet } from 'react-native';

import type { Users } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

/** A big icon-and-word button; lay several in a wrapping row. */
export function ActionTile({
  icon: Icon,
  label,
  onPress,
  danger,
  disabled,
}: {
  icon: typeof Users;
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  const ink = danger ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        buzz();
        onPress();
      }}
      style={({ pressed }) => [styles.tile, { backgroundColor: colors.bgMuted }, pressed && styles.pressed]}
    >
      <Icon size={24} color={ink} />
      <AppText variant="captionBold" color={ink} align="center" numberOfLines={2}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { width: '31%', flexGrow: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radius.lg, padding: spacing.xs },
  pressed: { transform: [{ scale: 0.96 }] },
});
