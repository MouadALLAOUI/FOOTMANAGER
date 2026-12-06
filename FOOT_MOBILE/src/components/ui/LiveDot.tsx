import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet } from 'react-native';

/** The beating dot of a match being played; it stays still when the phone asks for less motion. */
export function LiveDot({ color, size = 8 }: { color: string; size?: number }): React.JSX.Element {
  const [beat] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (still || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(beat, { toValue: 0.25, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(beat, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [beat]);
  return <Animated.View aria-hidden style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: beat }]} />;
}

const styles = StyleSheet.create({ dot: {} });
