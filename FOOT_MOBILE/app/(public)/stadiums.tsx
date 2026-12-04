import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Map as MapIcon, List as ListIcon, Search, X } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { PitchCard } from '@/components/stadium/PitchCard';
import { PitchMap } from '@/components/stadium/PitchMap';
import { stadiumTypeLabel, type StadiumData } from '@/components/stadium/StadiumCard';
import { usePublicStadiums, type PitchListParams, type StadiumApiItem } from '@/api/stadiums';

type ViewMode = 'list' | 'map';

// Filter values are the API's own: city names, types and player formats come from meta.filters.
export default function StadiumsScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const [searchText, setSearchText] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [playerFormat, setPlayerFormat] = useState<string | null>(null);
  const [coverage, setCoverage] = useState<'covered' | 'outdoor' | null>(null);
  const [mode, setMode] = useState<ViewMode>('list');

  const params: PitchListParams = {
    q: searchText.trim() || undefined,
    city: city ?? undefined,
    type: type ?? undefined,
    player_format: playerFormat ?? undefined,
    coverage: coverage ?? undefined,
  };

  const { data: response, isLoading, isError, refetch } = usePublicStadiums(params as never);
  const apiItems: StadiumApiItem[] = Array.isArray(response?.data) ? response.data : [];
  const filters = response?.meta?.filters;

  const pitches: StadiumData[] = apiItems.map((s) => ({
        id: s.id,
        name: s.name,
        city: s.city,
        address: s.address,
        type: s.type,
        playerFormat: s.player_format,
        pricePerHour: s.price_per_team ?? s.total_price,
        rating: s.rating,
        reviewsCount: s.reviews_count,
        image: s.cover_image_url,
        facilities: s.facilities,
        distanceKm: s.distance,
        isAvailable: s.is_available,
        capacity: s.capacity,
    isCovered: s.is_covered,
  }));

  const coordinates: Record<string, { latitude: number; longitude: number }> = {};
  for (const s of apiItems) {
    if (s.latitude != null && s.longitude != null) {
      coordinates[String(s.id)] = { latitude: s.latitude, longitude: s.longitude };
    }
  }
  const hasActiveFilter = !!(city || type || playerFormat || coverage || searchText.trim());

  const clearAll = () => {
    setSearchText('');
    setCity(null);
    setType(null);
    setPlayerFormat(null);
    setCoverage(null);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={20} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text, fontFamily: fontFamily.semibold }]}
            placeholder="ابحث عن ملعب بالاسم"
            placeholderTextColor={colors.textMuted}
            value={searchText}
            onChangeText={setSearchText}
            textAlign="right"
            returnKeyType="search"
            accessibilityLabel="ابحث عن ملعب بالاسم"
          />
          {searchText ? (
            <Pressable onPress={() => setSearchText('')} accessibilityRole="button" accessibilityLabel="مسح البحث" hitSlop={8}>
              <X size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* City (the API lists the cities it has pitches in) */}
      {filters?.cities && filters.cities.length > 0 ? (
        <ChipRow
          items={filters.cities}
          selected={city}
          onSelect={setCity}
          allLabel="كل المدن"
        />
      ) : null}

      {/* Compact filters: only the options the API supports */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.filterRow}>
        {filters?.types?.map((t) => (
          <FilterChip
            key={`type-${t}`}
            label={stadiumTypeLabel(t) ?? t}
            active={type === t}
            onPress={() => setType(type === t ? null : t)}
          />
        ))}
        {filters?.player_formats?.map((f) => (
          <FilterChip
            key={`format-${f}`}
            label={f}
            active={playerFormat === f}
            onPress={() => setPlayerFormat(playerFormat === f ? null : f)}
          />
        ))}
        <FilterChip label="مغطى" active={coverage === 'covered'} onPress={() => setCoverage(coverage === 'covered' ? null : 'covered')} />
        <FilterChip label="في الهواء" active={coverage === 'outdoor'} onPress={() => setCoverage(coverage === 'outdoor' ? null : 'outdoor')} />
      </ScrollView>

      {/* List / Map switch */}
      <View style={[styles.switchWrap, { backgroundColor: colors.bgMuted }]}>
        <SwitchButton
          label="قائمة"
          icon={<ListIcon size={16} color={mode === 'list' ? colors.charcoal : colors.textMuted} />}
          active={mode === 'list'}
          onPress={() => setMode('list')}
        />
        <SwitchButton
          label="خريطة"
          icon={<MapIcon size={16} color={mode === 'map' ? colors.charcoal : colors.textMuted} />}
          active={mode === 'map'}
          onPress={() => setMode('map')}
        />
      </View>

      {/* Results */}
      <View style={styles.results}>
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Text style={[styles.message, { color: colors.textMuted }]}>تعذّر تحميل الملاعب</Text>
            <Pressable onPress={() => void refetch()} accessibilityRole="button" style={styles.retryBtn}>
              <Text style={[styles.retryText, { color: colors.text }]}>إعادة المحاولة</Text>
            </Pressable>
          </View>
        ) : pitches.length === 0 ? (
          <View style={styles.center}>
            <Text style={[styles.message, { color: colors.textMuted }]}>
              {hasActiveFilter ? 'لا توجد ملاعب تطابق بحثك' : 'لا توجد ملاعب معروضة حالياً'}
            </Text>
            {hasActiveFilter ? (
              <Pressable onPress={clearAll} accessibilityRole="button" style={styles.retryBtn}>
                <Text style={[styles.retryText, { color: colors.text }]}>مسح الفلاتر</Text>
              </Pressable>
            ) : null}
          </View>
        ) : mode === 'list' ? (
          <FlatList
            data={pitches}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => <PitchCard pitch={item} />}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.mapWrap}>
            <PitchMap pitches={pitches} coordinates={coordinates} />
          </View>
        )}
      </View>
    </View>
  );
}

function ChipRow({
  items,
  selected,
  onSelect,
  allLabel,
}: {
  items: string[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  allLabel: string;
}): React.JSX.Element {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.filterRow}>
      <FilterChip label={allLabel} active={selected === null} onPress={() => onSelect(null)} />
      {items.map((item) => (
        <FilterChip key={item} label={item} active={selected === item} onPress={() => onSelect(selected === item ? null : item)} />
      ))}
    </ScrollView>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        { borderColor: active ? colors.charcoal : colors.border, backgroundColor: active ? colors.charcoal : colors.surface },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function SwitchButton({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.switchBtn, { backgroundColor: active ? colors.primary : 'transparent' }]}
    >
      {icon}
      <Text style={[styles.switchText, { color: active ? colors.charcoal : colors.textMuted }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
  },
  // Chip rows take only their own height; otherwise the scroll view grows and stretches the chips.
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  chipText: {
    fontSize: 13,
    fontFamily: fontFamily.bold,
  },
  switchWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  switchBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 11,
  },
  switchText: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
  },
  results: {
    flex: 1,
    marginTop: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  separator: {
    height: 14,
  },
  mapWrap: {
    flex: 1,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  message: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  retryText: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
    textDecorationLine: 'underline',
  },
});
