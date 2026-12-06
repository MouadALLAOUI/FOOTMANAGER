import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image as ImageIcon, MapPin, Users, Snowflake } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { stadiumTypeLabel, type StadiumData } from '@/components/stadium/StadiumCard';

interface PitchCardProps {
  pitch: StadiumData;
  // Set by the list: the card is a link to the details screen.
  onPress?: (pitch: StadiumData) => void;
}

// Discovery card. Every value shown comes from the API; a missing value is left out, never filled in.
export function PitchCard({ pitch, onPress }: PitchCardProps): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();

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
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.92 : 1 },
      ]}
    >
      <View style={[styles.media, { backgroundColor: colors.bgMuted }]}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : (
          <View style={styles.placeholder}>
            <ImageIcon size={28} color={colors.textMuted} />
          </View>
        )}
        {pitch.isAvailable === true ? (
          <View style={[styles.badge, { backgroundColor: colors.charcoal }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>متاح الآن</Text>
          </View>
        ) : pitch.isAvailable === false ? (
          <View style={[styles.badge, { backgroundColor: colors.surface }]}>
            <Text style={[styles.badgeText, { color: colors.textMuted }]}>غير متاح</Text>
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
            <Chip icon={<Users size={12} color={colors.textMuted} />} label={`${pitch.capacity} لاعب`} />
          ) : null}
          {pitch.isCovered === true ? (
            <Chip icon={<Snowflake size={12} color={colors.textMuted} />} label="مغطى" />
          ) : null}
        </View>

        <View style={styles.footer}>
          {pitch.pricePerHour != null ? (
            <Text style={[styles.price, { color: colors.text }]}>
              {pitch.pricePerHour} DH <Text style={[styles.priceUnit, { color: colors.textMuted }]}>/ ساعة</Text>
            </Text>
          ) : (
            <Text style={[styles.meta, { color: colors.textMuted }]}>السعر غير متوفر</Text>
          )}
          {pitch.isAvailable == null ? (
            <Text style={[styles.meta, { color: colors.textMuted }]}>التوفر غير معروف</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function Chip({ label, icon }: { label: string; icon?: React.ReactNode }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { borderColor: colors.border }]}>
      {icon}
      <Text style={[styles.chipText, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  media: {
    height: 150,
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
    top: 10,
    start: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: fontFamily.bold,
  },
  body: {
    padding: 14,
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontFamily: fontFamily.bold,
    textAlign: 'right',
  },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  meta: {
    fontSize: 12,
    fontFamily: fontFamily.regular,
    textAlign: 'right',
    flexShrink: 1,
  },
  chips: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11,
    fontFamily: fontFamily.semibold,
  },
  footer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontFamily: fontFamily.black,
  },
  priceUnit: {
    fontSize: 12,
    fontFamily: fontFamily.regular,
  },
});
