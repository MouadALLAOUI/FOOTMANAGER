import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { tr } from '@/i18n/tr';

// The official AJI NQSSRO emblem (assets/brand/aji-emblem.png), trimmed and transparent.
// Kept under its old name because many screens import it; the size prop sets the square.
const EMBLEM = require('../../../assets/brand/aji-emblem.png');

export function LogoPlaceholder({ size = 36 }: { size?: number }): React.JSX.Element {
  return (
    <Image
      source={EMBLEM}
      accessibilityLabel={tr('أجي نقصرو')}
      accessibilityIgnoresInvertColors
      resizeMode="contain"
      style={[styles.logo, { width: size, height: size }]}
    />
  );
}

const styles = StyleSheet.create({
  logo: { alignSelf: 'center' },
});
