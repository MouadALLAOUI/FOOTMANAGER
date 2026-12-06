import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '@/auth/AuthProvider';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Wordmark } from '@/components/ui/Wordmark';
import { fontFamily } from '@/theme/fonts';
import { tr } from '@/i18n/tr';

const MASCOT = require('../../assets/brand/aji-mascot.jpg');
// The mascot artwork has a white background, so the launch screen is white in every theme.
const SPLASH_BG = '#FFFFFF';
const INK = '#101418';
const MIN_SPLASH_DURATION_MS = 1200;

// Launch screen: covers the app while the saved session is restored, then fades out.
export function SessionRestoreGate({ children }: { children: ReactNode }): React.JSX.Element {
  const { isLoading } = useAuth();
  const [visible, setVisible] = useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [exitFade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isLoading && minTimeElapsed) {
      Animated.timing(exitFade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setVisible(false));
    }
  }, [isLoading, minTimeElapsed, exitFade]);

  if (!visible) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill}>{children}</View>

      <Animated.View style={[styles.overlay, { opacity: exitFade }]} pointerEvents={isLoading ? 'auto' : 'none'}>
        <StatusBar style="dark" />
        <Image source={MASCOT} style={styles.mascot} resizeMode="contain" accessibilityIgnoresInvertColors />
        <Wordmark size={36} color={INK} />
        <Text style={styles.tagline}>{tr(tr('الكرة تجمعنا'))}</Text>
        <ActivityIndicator color={INK} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: SPLASH_BG,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    zIndex: 100,
  },
  mascot: { width: 260, height: 348 },
  tagline: { color: INK, fontSize: 18, fontFamily: fontFamily.bold },
});
