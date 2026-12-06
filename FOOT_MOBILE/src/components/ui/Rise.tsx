import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Its content fades in and rises 10dp when the page opens, after `delay` ms.
 * Visible at once when the phone asks for less motion.
 */
export function Rise({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }): React.JSX.Element {
  const [shown] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (cancelled) return;
      if (still) {
        shown.setValue(1);
        return;
      }
      anim = Animated.timing(shown, { toValue: 1, duration: 320, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
      anim.start();
    });
    return () => {
      cancelled = true;
      anim?.stop();
      shown.setValue(1);
    };
  }, [delay, shown]);
  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  return <Animated.View style={[style, { opacity: shown, transform: [{ translateY }] }]}>{children}</Animated.View>;
}
