import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

const EMBLEM = require('../../../assets/brand/aji-emblem.png');

// "Aji n9sro": the official mark stands in for the letter A, so it is never shown beside a second wordmark.
export function Wordmark({ size = 32, color }: { size?: number; color?: string }): React.JSX.Element {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  return (
    // A Latin wordmark reads left to right, so an RTL layout has to be reversed back.
    <View
      style={[styles.row, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Aji n9sro"
    >
      <Image source={EMBLEM} resizeMode="contain" style={{ width: size * 1.15, height: size * 1.15 }} />
      <Text style={[styles.text, { color: color ?? colors.text, fontSize: size, lineHeight: size * 1.5 }]}>ji n9sro</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
  text: { fontFamily: fontFamily.black },
});
