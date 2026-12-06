import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { ChevronLeft } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import type { StadiumData } from '@/components/stadium/StadiumCard';
import { tr } from '@/i18n/tr';

interface PitchMapProps {
  pitches: StadiumData[];
  // Pitches without latitude/longitude cannot be placed, so they are left off the map.
  coordinates: Record<string, { latitude: number; longitude: number }>;
}

// Map of pitches that have real coordinates. Nothing is placed at a made-up location.
export function PitchMap({ pitches, coordinates }: PitchMapProps): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const mapRef = useRef<MapView>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const placed = useMemo(
    () => pitches.filter((p) => coordinates[String(p.id)] != null),
    [pitches, coordinates],
  );

  const initialRegion: Region | undefined = useMemo(() => {
    if (placed.length === 0) return undefined;
    const first = coordinates[String(placed[0].id)];
    return { latitude: first.latitude, longitude: first.longitude, latitudeDelta: 0.1, longitudeDelta: 0.1 };
  }, [placed, coordinates]);

  const selected = placed.find((p) => String(p.id) === selectedId) ?? null;

  if (placed.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.bgMuted }]}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {tr('لا تتوفر مواقع على الخريطة لهذه الملاعب')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        onPress={() => setSelectedId(null)}
      >
        {placed.map((pitch) => {
          const point = coordinates[String(pitch.id)];
          return (
            <Marker
              key={String(pitch.id)}
              coordinate={point}
              title={pitch.name}
              pinColor={colors.primary}
              onPress={() => setSelectedId(String(pitch.id))}
            />
          );
        })}
      </MapView>

      {selected ? (
        <Pressable
          onPress={() => router.push(`/(public)/stadiums/${selected.id}` as never)}
          accessibilityRole="button"
          accessibilityLabel={tr('عرض {0}', [selected.name])}
          style={[styles.preview, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.previewText}>
            <Text style={[styles.previewName, { color: colors.text }]} numberOfLines={1}>
              {selected.name}
            </Text>
            {selected.pricePerHour != null ? (
              <Text style={[styles.previewMeta, { color: colors.textMuted }]}>
                {tr('{0} DH / ساعة', [selected.pricePerHour])}
              </Text>
            ) : null}
          </View>
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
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
  preview: {
    position: 'absolute',
    bottom: 12,
    start: 12,
    end: 12,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  previewText: {
    flex: 1,
    gap: 2,
  },
  previewName: {
    fontSize: 15,
    fontFamily: fontFamily.bold,
    textAlign: 'right',
  },
  previewMeta: {
    fontSize: 12,
    fontFamily: fontFamily.regular,
    textAlign: 'right',
  },
});
