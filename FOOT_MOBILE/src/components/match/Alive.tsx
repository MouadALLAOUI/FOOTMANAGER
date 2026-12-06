import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet } from 'react-native';

import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

const native = Platform.OS !== 'web';

/** A buzz confirms the tap without looking at the screen. */
export const buzz = (done = false): void => {
  if (!native) return;
  void (done ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
};

/** Breathing dot beside a running match; still when the phone asks for less motion. */
export function LiveDot({ color }: { color?: string }): React.JSX.Element {
  const { colors } = useTheme();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let gone = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || gone) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.2, duration: 700, useNativeDriver: native }),
          Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: native }),
        ]),
      );
      loop.start();
    });
    return () => {
      gone = true;
      loop?.stop();
    };
  }, [opacity]);

  return <Animated.View style={[styles.dot, { backgroundColor: color ?? colors.danger, opacity }]} />;
}

/** A score that jumps when it changes. */
export function ScoreDigit({ value, size = 36 }: { value: number; size?: number }): React.JSX.Element {
  const { colors } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const previous = useRef(value);

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    scale.setValue(1.6);
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: native }).start();
  }, [value, scale]);

  return <Animated.Text style={[styles.digit, { color: colors.primary, fontSize: size, lineHeight: size * 1.35, transform: [{ scale }] }]}>{value}</Animated.Text>;
}

const styles = StyleSheet.create({
  dot: { width: 8, height: 8, borderRadius: 4 },
  digit: { fontFamily: fontFamily.black, fontVariant: ['tabular-nums'] },
});
