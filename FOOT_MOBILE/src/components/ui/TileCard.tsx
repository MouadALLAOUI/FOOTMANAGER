import type { ReactNode } from 'react';
import { Image, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { buzz } from '@/components/match/Alive';
import { useTheme } from '@/theme/ThemeProvider';
import { shadows } from '@/theme/shadows';
import { radius, spacing } from '@/theme/spacing';
import { resolveImageUrl } from '@/utils/image';
import { AppText } from './AppText';

/** Cards side by side; pass `columns` to each TileCard inside. */
export function CardGrid({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }): React.JSX.Element {
  return <View style={[styles.grid, style]}>{children}</View>;
}

/**
 * The app's card for anything with a face (tournament, team, player, pitch):
 * picture on top, details under it, the whole card pressable.
 */
export function TileCard({
  title,
  lines = [],
  image,
  contain,
  placeholder,
  tag,
  corner,
  columns = 2,
  dark,
  onPress,
}: {
  title: string;
  lines?: (string | null | undefined)[];
  image?: string | null;
  /** logos are shown whole; photos fill the frame */
  contain?: boolean;
  /** drawn in the picture area while there is no image */
  placeholder?: ReactNode;
  tag?: { label: string; color: string; ink: string } | null;
  /** a number or mark over the picture */
  corner?: ReactNode;
  columns?: 2 | 3;
  dark?: boolean;
  onPress?: () => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  const uri = resolveImageUrl(image);
  const details = lines.filter((line): line is string => !!line);
  const ink = dark ? colors.textOnDark : colors.text;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[title, tag?.label, ...details].filter(Boolean).join(' ')}
      disabled={!onPress}
      onPress={() => {
        buzz();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.card,
        columns === 3 ? styles.third : styles.half,
        { backgroundColor: dark ? colors.charcoal : colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <View style={[columns === 3 ? styles.square : styles.wide, styles.media, { backgroundColor: colors.bgMuted }]}>
        {uri ? <Image source={{ uri }} style={styles.image} resizeMode={contain ? 'contain' : 'cover'} /> : placeholder}
        {corner ? <View style={styles.corner}>{corner}</View> : null}
      </View>
      <View style={styles.body}>
        <AppText variant={columns === 3 ? 'captionBold' : 'bodyBold'} align="center" numberOfLines={2} color={ink}>
          {title}
        </AppText>
        {details.map((line) => (
          <AppText key={line} variant="caption" align="center" numberOfLines={1} color={dark ? colors.textOnDark : colors.textMuted}>
            {line}
          </AppText>
        ))}
        {tag ? (
          <View style={[styles.tag, { backgroundColor: tag.color }]}>
            <AppText variant="captionBold" numberOfLines={1} color={tag.ink}>
              {tag.label}
            </AppText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { borderRadius: radius.lg, overflow: 'hidden', ...shadows.sm },
  // a fixed share each, so a lone card on the last row does not stretch
  half: { width: '48.5%' },
  third: { width: '31.5%' },
  wide: { aspectRatio: 4 / 3 },
  square: { aspectRatio: 1 },
  media: { alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  corner: { position: 'absolute', top: spacing.xs, start: spacing.xs },
  body: { padding: spacing.xs, gap: 2, alignItems: 'center' },
  tag: { borderRadius: radius.full, paddingHorizontal: spacing.sm, maxWidth: '100%' },
  pressed: { transform: [{ scale: 0.96 }] },
});
