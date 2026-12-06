import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, MapPin, Users, Snowflake } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { ThemedArt } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { stadiumTypeLabel, type StadiumData } from '@/components/stadium/StadiumCard';
import { tr } from '@/i18n/tr';

interface PitchCardProps {
  pitch: StadiumData;
  // Set by the list: the card is a link to the details screen.
  onPress?: (pitch: StadiumData) => void;
}

// Discovery card. Every value shown comes from the API; a missing value is left out, never filled in.
export function PitchCard({ pitch, onPress }: PitchCardProps): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const open = () => {
    if (onPress) onPress(pitch);
    else router.push(`/(public)/stadiums/${pitch.id}` as never);
  };

  const cover = resolveImageUrl(pitch.image);
  const typeLabel = stadiumTypeLabel(pitch.type);
  const location = [pitch.city, pitch.address].filter(Boolean).join(' - ');
  const formatLabel = pitch.playerFormat ?? null;

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={pitch.name}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.94 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] },
      ]}
    >
      <View style={[styles.media, { backgroundColor: colors.bgMuted }]}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : (
          <View style={styles.placeholder}>
            <ThemedArt scene="noPhotoPitch" width="100%" height="100%" />
          </View>
        )}

        {/* availability: lime when it can be booked now, quiet otherwise */}
        {pitch.isAvailable === true ? (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <View style={[styles.dot, { backgroundColor: colors.charcoal }]} />
            <Text style={[styles.badgeText, { color: colors.charcoal }]}>{tr(tr('متاح الآن'))}</Text>
          </View>
        ) : pitch.isAvailable === false ? (
          <View style={[styles.badge, { backgroundColor: isDark ? colors.surfaceCard : colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
            <Text style={[styles.badgeText, { color: colors.textMuted }]}>{tr(tr('غير متاح'))}</Text>
          </View>
        ) : null}

        {/* price sits on the picture, so the card reads from across the list */}
        {pitch.pricePerHour != null ? (
          <View style={[styles.pricePill, { backgroundColor: colors.charcoal }]}>
            <Text style={[styles.priceText, { color: colors.textOnDark }]}>
              {pitch.pricePerHour} DH
            </Text>
            <Text style={[styles.priceUnit, { color: colors.primary }]}>{tr(tr('/ ساعة'))}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {pitch.name}
        </Text>

        {location ? (
          <View style={styles.row}>
            <MapPin size={14} color={colors.textMuted} />
            <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
              {location}
            </Text>
          </View>
        ) : null}

        <View style={styles.chips}>
          {typeLabel ? <Chip label={typeLabel} /> : null}
          {formatLabel ? <Chip label={formatLabel} /> : null}
          {pitch.capacity != null ? (
            <Chip icon={<Users size={12} color={colors.textMuted} />} label={tr('{0} لاعب', [pitch.capacity])} />
          ) : null}
          {pitch.isCovered === true ? (
            <Chip icon={<Snowflake size={12} color={colors.textMuted} />} label={tr('مغطى')} />
          ) : null}
        </View>

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={[styles.footerText, { color: colors.text }]}>{tr(tr('عرض الملعب'))}</Text>
          <View style={[styles.arrow, { backgroundColor: colors.primary }]}>
            <ChevronLeft size={16} color={colors.charcoal} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function Chip({ label, icon }: { label: string; icon?: React.ReactNode }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
      {icon}
      <Text style={[styles.chipText, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  media: {
    height: 170,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 12,
    start: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: {
    fontSize: 12,
    fontFamily: fontFamily.bold,
  },
  pricePill: {
    position: 'absolute',
    bottom: 12,
    end: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  priceText: { fontSize: 15, fontFamily: fontFamily.black },
  priceUnit: { fontSize: 11, fontFamily: fontFamily.semibold },
  body: {
    padding: 16,
    gap: 10,
  },
  name: {
    fontSize: 18,
    lineHeight: 26,
    fontFamily: fontFamily.black,
    textAlign: 'right',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  meta: {
    fontSize: 13,
    fontFamily: fontFamily.regular,
    textAlign: 'right',
    flexShrink: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 2,
    borderTopWidth: 1,
  },
  footerText: { fontSize: 14, fontFamily: fontFamily.bold },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
