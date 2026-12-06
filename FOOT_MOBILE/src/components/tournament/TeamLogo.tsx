import React from 'react';
import { Image, View } from 'react-native';
import { Shield } from '@/components/icons';

import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';

interface TeamLogoProps {
  logoUrl?: string | null;
  size?: number;
}

// Team crest from the API, or a neutral shield when the team has no logo.
export function TeamLogo({ logoUrl, size = 36 }: TeamLogoProps): React.JSX.Element {
  const { colors } = useTheme();
  const uri = resolveImageUrl(logoUrl);
  const box = { width: size, height: size };

  if (uri) {
    return <Image source={{ uri }} style={box} resizeMode="contain" />;
  }
  return (
    <View style={box}>
      <Shield size={size} color={colors.textSubtle} />
    </View>
  );
}
