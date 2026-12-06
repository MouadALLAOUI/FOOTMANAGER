import { Image, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { coverFor } from '@/utils/cover';
import { resolveImageUrl } from '@/utils/image';
import { Art, type SceneName, TONES } from './Art';

/** A tournament's picture: its own cover, otherwise its illustration with its logo (untouched) on it. */
export function TournamentCover({
  id,
  cover,
  logo,
  withLogo = true,
}: {
  id: number;
  cover?: string | null;
  logo?: string | null;
  /** false when the logo is shown on its own elsewhere */
  withLogo?: boolean;
}): React.JSX.Element {
  const photo = resolveImageUrl(cover);
  if (photo) return <Image source={{ uri: photo }} style={styles.fill} resizeMode="cover" />;
  const { scene, tone } = coverFor(id);
  const mark = withLogo ? resolveImageUrl(logo) : null;
  return (
    <View style={styles.fill}>
      <Art scene={scene} ink={TONES[tone]} background />
      {mark ? <Image source={{ uri: mark }} style={styles.logo} resizeMode="contain" /> : null}
    </View>
  );
}

/** An illustration that follows the light or dark theme: empty states, onboarding, missing photos. */
export function ThemedArt({ scene, width = 200, height }: { scene: SceneName; width?: number | `${number}%`; height?: number | `${number}%` }): React.JSX.Element {
  const { colors } = useTheme();
  const ink = { fg: colors.text, accent: colors.primary, mute: TONES.paper.mute, bg: colors.surface };
  return <Art scene={scene} ink={ink} width={width} height={height ?? (typeof width === 'number' ? width * 0.75 : '100%')} />;
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  // sits at the start corner so the scene stays readable
  logo: { position: 'absolute', bottom: '6%', start: '4%', width: '30%', height: '36%' },
});
