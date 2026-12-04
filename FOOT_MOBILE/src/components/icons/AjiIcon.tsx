import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { ICONS, type IconName } from './registry';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  state?: 'default' | 'active' | 'disabled';
  accessibilityLabel?: string;
}

// An icon by meaning, with the three states. Active is charcoal on a lime tile: lime alone is
// unreadable on a light background.
export function AjiIcon({ name, size = 24, color, state = 'default', accessibilityLabel }: Props): React.JSX.Element {
  const { colors } = useTheme();
  const Glyph = ICONS[name];
  const active = state === 'active';
  const tint = color ?? (active ? colors.textOnPrimary : state === 'disabled' ? colors.textMuted : colors.text);

  return (
    <View
      style={[
        active && [styles.tile, { backgroundColor: colors.primary, borderRadius: size * 0.4 }],
        state === 'disabled' && styles.disabled,
      ]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
    >
      <Glyph size={size} color={tint} fill={active && name === 'nav.home' ? tint : 'none'} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { padding: 6, alignSelf: 'center' },
  disabled: { opacity: 0.4 },
});
