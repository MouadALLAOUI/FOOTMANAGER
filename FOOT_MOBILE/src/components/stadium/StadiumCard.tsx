import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, Star } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { ThemedArt } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

// Only fields the API returns. Anything missing is left out, never filled with a default.
export interface StadiumData {
  id: string | number;
  name: string;
  city?: string | null;
  address?: string | null;
  type?: string | null;
  playerFormat?: string | null;
  pricePerHour?: number | null;
  rating?: number | null;
  reviewsCount?: number | null;
  image?: string | null;
  facilities?: string[];
  distanceKm?: number | null;
  isAvailable?: boolean | null;
  capacity?: number | null;
  isCovered?: boolean | null;
}

interface StadiumCardProps {
  stadium: StadiumData;
  onPress?: (stadium: StadiumData) => void;
  // compact: image and name only, used in horizontal rows on the home page.
  compact?: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  minifoot: 'ملعب مصغر',
  synthetic: 'عشب صناعي',
  grass: 'عشب طبيعي',
  cement: 'إسمنت',
  salle: 'قاعة مغطاة',
};

export function stadiumTypeLabel(type: string | null | undefined): string | null {
  return (type && TYPE_LABELS[type]) || null;
}

export function StadiumCard({ stadium, onPress, compact = false }: StadiumCardProps): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();

  const open = () => {
    if (onPress) onPress(stadium);
    else router.push(`/(public)/stadiums/${stadium.id}` as never);
  };

  const cover = resolveImageUrl(stadium.image);
  const typeLabel = stadiumTypeLabel(stadium.type);
  const location = [stadium.city, stadium.address].filter(Boolean).join(' - ');
  const hasRating = stadium.reviewsCount != null && stadium.reviewsCount > 0 && stadium.rating != null;
  const facilities = (stadium.facilities ?? []).slice(0, 3);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        compact ? styles.cardCompact : null,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      onPress={open}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={stadium.name}
    >
      <View style={[styles.imageWrap, compact ? styles.imageWrapCompact : null, { backgroundColor: colors.bgMuted }]}>
        {cover ? <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" /> : <ThemedArt scene="noPhotoPitch" width="100%" height="100%" />}
        {typeLabel ? (
          <View style={[styles.typeBadge, { backgroundColor: colors.surface }]}>
            <Text style={[styles.typeBadgeText, { color: colors.text }]}>{typeLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {stadium.name}
        </Text>

        {location ? (
          <View style={styles.metaRow}>
            <MapPin size={13} color={colors.textMuted} />
            <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
              {location}
            </Text>
          </View>
        ) : null}

        {!compact ? (
          <>
            <View style={styles.factsRow}>
              {stadium.playerFormat ? (
                <View style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
                  <Text style={[styles.chipText, { color: colors.text }]}>{stadium.playerFormat}</Text>
                </View>
              ) : null}
              {facilities.map((facility) => (
                <View key={facility} style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
                  <Text style={[styles.chipText, { color: colors.text }]}>{facility}</Text>
                </View>
              ))}
            </View>

            <View style={styles.footer}>
              <View style={styles.footerLeft}>
                {hasRating ? (
                  <View style={styles.metaRow}>
                    <Star size={13} color={colors.primary} fill={colors.primary} />
                    <Text style={[styles.meta, { color: colors.text }]}>
                      {stadium.rating} ({stadium.reviewsCount})
                    </Text>
                  </View>
                ) : null}
                {stadium.pricePerHour != null ? (
                  <Text style={[styles.price, { color: colors.text }]}>{tr('{0} DH / ساعة', [stadium.pricePerHour])}</Text>
                ) : null}
              </View>
              <View style={[styles.cta, { backgroundColor: colors.primary }]}>
                <Text style={styles.ctaText}>{tr(tr('عرض الأوقات'))}</Text>
              </View>
            </View>
          </>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  cardCompact: { width: 240 },
  imageWrap: { height: 160 },
  imageWrapCompact: { height: 120 },
  image: { width: '100%', height: '100%' },
  typeBadge: {
    position: 'absolute',
    top: 10,
    end: 10,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  typeBadgeText: { fontSize: 11, fontFamily: fontFamily.bold },
  body: { padding: 14, gap: 8 },
  name: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
  factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 11, fontFamily: fontFamily.semibold },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 },
  footerLeft: { flex: 1, gap: 4 },
  price: { fontSize: 14, fontFamily: fontFamily.extrabold },
  cta: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  ctaText: { color: '#101418', fontSize: 13, fontFamily: fontFamily.extrabold },
});
