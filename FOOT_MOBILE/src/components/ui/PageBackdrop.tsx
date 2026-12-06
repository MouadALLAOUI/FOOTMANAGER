import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * The page ground behind every screen: faint pitch markings and a lime breath at the top.
 * Put it first inside a screen's root, which keeps its own background colour.
 */
export function PageBackdrop(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const line = isDark ? colors.primary : colors.charcoal;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="page-breath" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={isDark ? 0.1 : 0.16} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="390" height="260" fill="url(#page-breath)" />
        <G stroke={line} strokeOpacity={isDark ? 0.08 : 0.06} strokeWidth={2} fill="none">
          {/* touchlines, halfway line and centre circle */}
          <Rect x="14" y="-20" width="362" height="884" rx="6" />
          <Path d="M14 380 H376" />
          <Circle cx="195" cy="380" r="72" />
          {/* penalty area, goal area and the arc at the foot of the page */}
          <Path d="M80 864 V690 H310 V864" />
          <Path d="M140 864 V790 H250 V864" />
          <Path d="M158 690 A62 62 0 0 1 232 690" />
        </G>
        <G fill={line} fillOpacity={isDark ? 0.1 : 0.08}>
          <Circle cx="195" cy="380" r="4" />
          <Circle cx="195" cy="740" r="3.5" />
        </G>
      </Svg>
    </View>
  );
}
