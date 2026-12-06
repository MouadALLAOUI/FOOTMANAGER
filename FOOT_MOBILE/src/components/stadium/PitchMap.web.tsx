import React from 'react';
import { StyleSheet, View } from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import type { StadiumData } from '@/components/stadium/StadiumCard';
import { tr } from '@/i18n/tr';

interface PitchMapProps {
  pitches: StadiumData[];
  coordinates: Record<string, { latitude: number; longitude: number }>;
}

// Web build: react-native-maps has no web implementation, so the map is replaced by a notice.
export function PitchMap(_props: PitchMapProps): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: colors.bgMuted }]}>
      <Text style={[styles.emptyText, { color: colors.textMuted }]}>
        {tr('الخريطة متاحة في تطبيق الهاتف فقط')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
  },
});
