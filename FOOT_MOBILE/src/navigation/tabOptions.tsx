import { StyleSheet, View, type ColorValue } from 'react-native';
import type { LucideIcon } from '@/components/icons';
import type { ThemeColors } from '@/theme/colors';
import { fontFamily } from '@/theme/fonts';

export function baseTabScreenOptions(colors: ThemeColors, activeColor?: string) {
  const active = activeColor || colors.primary;
  return {
    headerShown: false,
    tabBarActiveTintColor: active,
    tabBarInactiveTintColor: colors.textSubtle,
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      paddingTop: 8,
      paddingBottom: 8,
      height: 72,
    },
    tabBarLabelStyle: { fontSize: 12, fontFamily: fontFamily.bold },
  };
}

/** A tab icon with the same lime mark above it as the custom tab bar of the other roles. */
export function tabIcon(Icon: LucideIcon, lime: string, fillHome = false) {
  return function TabIcon({ color: tint, size, focused }: { color: ColorValue; size: number; focused: boolean }): React.JSX.Element {
    const color = tint as string;
    return (
      <View style={styles.wrap}>
        {focused ? <View style={[styles.mark, { backgroundColor: lime }]} /> : null}
        <Icon size={Math.min(size, 22)} color={color} fill={fillHome && focused ? color : 'none'} />
      </View>
    );
  };
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', top: -10, width: 18, height: 3, borderRadius: 1.5 },
});
