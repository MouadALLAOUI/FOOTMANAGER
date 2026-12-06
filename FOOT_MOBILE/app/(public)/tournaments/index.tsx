import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, ChevronLeft, MapPin, Search, Shield, Trophy, Users, X } from '@/components/icons';

import { useTheme } from '@/theme/ThemeProvider';
import {
  usePublicTournaments,
  useLiveTournamentMatches,
  type PublicTournamentItem,
} from '@/api/publicTournaments';
import { resolveImageUrl } from '@/utils/image';

type Filter = 'all' | 'registration' | 'upcoming' | 'ongoing' | 'completed';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'registration', label: 'التسجيل مفتوح' },
  { key: 'upcoming', label: 'قادمة' },
  { key: 'ongoing', label: 'جارية' },
  { key: 'completed', label: 'منتهية' },
];

function formatDay(value: string): string {
  return new Date(value).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' });
}

// Local calendar date (YYYY-MM-DD), so "today" matches what the user sees.
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Open for registration and not full. Both values come from the API.
function isRegistrationOpen(t: PublicTournamentItem): boolean {
  return t.status === 'open_for_registration' && t.registration_open !== false && t.is_full !== true;
}

// "Upcoming" is not a backend status: it means registration is open or closed and the start is not past yet.
function isUpcoming(t: PublicTournamentItem, today: string): boolean {
  if (t.status !== 'open_for_registration' && t.status !== 'registration_closed') return false;
  return !t.start_date || t.start_date >= today;
}

// Registration label from the API's status and flags only. Null when there is nothing honest to show.
function registrationLabel(t: PublicTournamentItem): string | null {
  if (t.status === 'completed') return 'منتهية';
  if (t.status === 'in_progress') return 'جارية';
  if (t.status === 'registration_closed') return 'التسجيل مغلق';
  if (t.status === 'open_for_registration') {
    if (t.is_full === true) return 'مكتمل العدد';
    if (t.registration_open === false) return 'التسجيل مغلق';
    return 'التسجيل مفتوح';
  }
  return null;
}

function teamsLine(t: PublicTournamentItem): string | null {
  if (typeof t.registered_teams_count === 'number' && typeof t.teams_count === 'number') {
    return `${t.registered_teams_count} من ${t.teams_count} فرق`;
  }
  if (typeof t.teams_count === 'number') return `${t.teams_count} فرق`;
  return null;
}

function byStartAsc(a: PublicTournamentItem, b: PublicTournamentItem): number {
  return (a.start_date ?? '9999-12-31').localeCompare(b.start_date ?? '9999-12-31');
}

function byRegistrationEndAsc(a: PublicTournamentItem, b: PublicTournamentItem): number {
  return (a.registration_end_at ?? '9999-12-31').localeCompare(b.registration_end_at ?? '9999-12-31');
}

export default function TournamentsListScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [searchText, setSearchText] = useState('');

  const { data: tournamentsResponse, isLoading, isError, refetch } = usePublicTournaments();
  const all: PublicTournamentItem[] = Array.isArray(tournamentsResponse?.data) ? tournamentsResponse.data : [];

  const { data: liveMatchesData } = useLiveTournamentMatches();
  const liveList = Array.isArray(liveMatchesData?.data?.live) ? liveMatchesData.data.live : [];
  const upcomingList = Array.isArray(liveMatchesData?.data?.upcoming) ? liveMatchesData.data.upcoming : [];
  const recentResults = liveList.length ? liveList : upcomingList.slice(0, 3);

  const today = todayIso();
  const query = searchText.trim().toLowerCase();
  const matchesSearch = (t: PublicTournamentItem) => !query || t.name.toLowerCase().includes(query);

  const ongoing = all.filter((t) => t.status === 'in_progress' && matchesSearch(t));
  const upcoming = all.filter((t) => isUpcoming(t, today) && matchesSearch(t)).sort(byStartAsc);
  const registration = all.filter((t) => isRegistrationOpen(t) && matchesSearch(t)).sort(byRegistrationEndAsc);
  const completed = all.filter((t) => t.status === 'completed' && matchesSearch(t));

  // Featured is derived, not flagged by the API: ongoing first, then the registration closing soonest, then the next upcoming.
  const showFeatured = filter === 'all' && !query;
  const featuredPool = all.filter((t) => t.status === 'in_progress')[0]
    ?? [...all.filter(isRegistrationOpen)].sort(byRegistrationEndAsc)[0]
    ?? [...all.filter((t) => isUpcoming(t, today))].sort(byStartAsc)[0]
    ?? null;
  const featured = showFeatured ? featuredPool : null;
  const featuredRegLabel = featured ? registrationLabel(featured) : null;
  const featuredCover = featured ? resolveImageUrl(featured.cover_url || featured.logo_url) : null;

  const showAll = filter === 'all';
  const showOngoing = showAll || filter === 'ongoing';
  const showUpcomingSection = showAll || filter === 'upcoming';

  const hasAnything = all.length > 0;
  const noMatches = hasAnything && ongoing.length + upcoming.length + registration.length + completed.length === 0;

  return (
    <View style={[ds.screen, { backgroundColor: colors.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={ds.scrollContent}>
        {/* Search by tournament name */}
        <View style={[ds.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={20} color={colors.textMuted} />
          <TextInput
            style={[ds.searchInput, { color: colors.text, fontFamily: fontFamily.semibold }]}
            placeholder="ابحث باسم البطولة"
            placeholderTextColor={colors.textMuted}
            value={searchText}
            onChangeText={setSearchText}
            textAlign="right"
            returnKeyType="search"
            accessibilityLabel="ابحث باسم البطولة"
          />
          {searchText ? (
            <Pressable onPress={() => setSearchText('')} accessibilityRole="button" accessibilityLabel="مسح البحث" hitSlop={8}>
              <X size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Compact status filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ds.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  ds.filterChip,
                  { backgroundColor: active ? colors.charcoal : colors.surface, borderColor: active ? colors.charcoal : colors.border },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[ds.filterText, { color: active ? colors.primary : colors.text }]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <View style={ds.centerBox}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isError ? (
          <View style={ds.centerBox}>
            <Text style={[ds.emptyText, { color: colors.textMuted }]}>تعذّر تحميل البطولات</Text>
            <Pressable onPress={() => void refetch()} accessibilityRole="button" style={ds.retryBtn}>
              <Text style={[ds.retryText, { color: colors.text }]}>إعادة المحاولة</Text>
            </Pressable>
          </View>
        ) : !hasAnything ? (
          <EmptyBox text="لا توجد بطولات معروضة حالياً" colors={colors} />
        ) : (
          <>
            {/* Featured: charcoal card with lime accents, only on the unfiltered view */}
            {featured ? (
              <TouchableOpacity
                style={[ds.featured, { backgroundColor: colors.charcoal }]}
                onPress={() => router.push(`/(public)/tournaments/${featured.id}` as never)}
                activeOpacity={0.9}
                accessibilityRole="button"
                accessibilityLabel={featured.name}
              >
                {featuredCover ? (
                  <Image source={{ uri: featuredCover }} style={ds.featuredCover} resizeMode="cover" accessibilityIgnoresInvertColors />
                ) : null}
                <View style={ds.featuredBody}>
                  <View style={ds.featuredTop}>
                    <View style={[ds.featuredBadge, { backgroundColor: colors.primary }]}>
                      <Text style={[ds.featuredBadgeText, { color: colors.charcoal }]}>مميزة</Text>
                    </View>
                    {featuredRegLabel ? <Text style={[ds.featuredReg, { color: colors.primary }]}>{featuredRegLabel}</Text> : null}
                  </View>
                  <Text style={[ds.featuredTitle, { color: colors.textOnDark }]} numberOfLines={2}>
                    {featured.name}
                  </Text>
                  {[featured.location, featured.start_date ? formatDay(featured.start_date) : null, teamsLine(featured)]
                    .filter(Boolean)
                    .map((line) => (
                      <Text key={line as string} style={[ds.featuredMeta, { color: colors.textOnDark }]} numberOfLines={1}>
                        {line}
                      </Text>
                    ))}
                </View>
              </TouchableOpacity>
            ) : null}

            {noMatches ? <EmptyBox text="لا توجد بطولات تطابق بحثك" colors={colors} /> : null}

            {showOngoing && (!showAll || ongoing.length > 0) ? (
              <Section title="البطولات الجارية" colors={colors}>
                {ongoing.length === 0 ? (
                  <EmptyBox text="لا توجد بطولات جارية حالياً" colors={colors} />
                ) : (
                  ongoing.map((t) => <DiscoveryCard key={t.id} t={t} colors={colors} onPress={() => router.push(`/(public)/tournaments/${t.id}` as never)} />)
                )}
              </Section>
            ) : null}

            {filter === 'registration' ? (
              <Section title="التسجيل مفتوح" colors={colors}>
                {registration.length === 0 ? (
                  <EmptyBox text="لا توجد بطولات مفتوحة للتسجيل" colors={colors} />
                ) : (
                  registration.map((t) => <DiscoveryCard key={t.id} t={t} colors={colors} onPress={() => router.push(`/(public)/tournaments/${t.id}` as never)} />)
                )}
              </Section>
            ) : null}

            {showUpcomingSection && (!showAll || upcoming.length > 0) ? (
              <Section title="بطولات قادمة" colors={colors}>
                {upcoming.length === 0 ? (
                  <EmptyBox text="لا توجد بطولات قادمة معلنة" colors={colors} />
                ) : (
                  upcoming.map((t) => <DiscoveryCard key={t.id} t={t} colors={colors} onPress={() => router.push(`/(public)/tournaments/${t.id}` as never)} />)
                )}
              </Section>
            ) : null}

            {filter === 'completed' ? (
              <Section title="بطولات منتهية" colors={colors}>
                {completed.length === 0 ? (
                  <EmptyBox text="لا توجد بطولات منتهية" colors={colors} />
                ) : (
                  completed.map((t) => <DiscoveryCard key={t.id} t={t} colors={colors} onPress={() => router.push(`/(public)/tournaments/${t.id}` as never)} />)
                )}
              </Section>
            ) : null}

        {/* Results */}
        {showAll && recentResults.length > 0 ? (
        <Section title="آخر النتائج" colors={colors}>
          {recentResults.length === 0 ? (
            <EmptyBox text="لا توجد نتائج أو مباريات مسجلة حالياً" colors={colors} />
          ) : (
            recentResults.map((m, idx) => {
              const isLive = m.status === 'live';
              const scored = m.home_score != null && m.away_score != null;
              // Each match carries its own tournament and its FootballMatch id (match_id).
              const tournamentId = m.tournament?.id ?? null;
              const matchId = m.match_id ?? null;
              const canOpen = tournamentId != null && matchId != null;
              return (
                <TouchableOpacity
                  key={m.id ?? idx}
                  style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => {
                    if (canOpen) router.push(`/(public)/tournaments/${tournamentId}/match/${matchId}` as any);
                  }}
                  disabled={!canOpen}
                  activeOpacity={0.88}
                  accessibilityRole="button"
                >
                  <View style={styles.resultTop}>
                    <View style={[styles.pill, { backgroundColor: isLive ? colors.primary : colors.bgMuted }]}>
                      <Text style={[styles.pillText, { color: isLive ? colors.textOnPrimary : colors.textMuted }]}>
                        {isLive ? 'مباشر' : 'مباراة'}
                      </Text>
                    </View>
                    {m.tournament?.name ? (
                      <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                        {m.tournament.name}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.resultRow}>
                    <TeamSide name={m.home_team?.name} logoUrl={m.home_team?.logo_url} colors={colors} />
                    <View style={[styles.scoreBox, { backgroundColor: colors.bgMuted }]}>
                      <Text style={[styles.scoreText, { color: colors.text }]}>
                        {scored ? `${m.home_score} - ${m.away_score}` : 'VS'}
                      </Text>
                    </View>
                    <TeamSide name={m.away_team?.name} logoUrl={m.away_team?.logo_url} colors={colors} />
                  </View>

                  {m.scheduled_at ? (
                    <View style={styles.metaRow}>
                      <Calendar size={12} color={colors.textMuted} />
                      <Text style={[styles.metaText, { color: colors.textMuted }]}>{formatDay(m.scheduled_at)}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </Section>
        ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

type Colors = ReturnType<typeof useTheme>['colors'];

function Section({
  title,
  colors,
  children,
}: {
  title: string;
  colors: Colors;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function EmptyBox({ text, colors }: { text: string; colors: Colors }): React.JSX.Element {
  return (
    <View style={[styles.emptyBox, { borderColor: colors.border }]}>
      <Text style={[styles.emptyText, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

function TeamSide({
  name,
  logoUrl,
  colors,
}: {
  name?: string | null;
  logoUrl?: string | null;
  colors: Colors;
}): React.JSX.Element {
  const resolved = logoUrl ? resolveImageUrl(logoUrl) : null;
  return (
    <View style={styles.teamSide}>
      {resolved ? (
        <Image source={{ uri: resolved }} style={styles.teamLogo} resizeMode="cover" />
      ) : (
        <View style={[styles.teamLogo, styles.teamLogoFallback, { backgroundColor: colors.bgMuted, borderColor: colors.border }]}>
          <Shield size={18} color={colors.textMuted} />
        </View>
      )}
      <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
        {name || '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  section: { marginHorizontal: 16, marginTop: 22, gap: 10 },
  sectionTitle: { fontSize: 18, fontFamily: fontFamily.black, textAlign: 'right' },
  sectionBody: { gap: 10 },

  // Featured
  featuredCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  featuredCover: { height: 160, alignItems: 'center', justifyContent: 'center' },
  featuredImage: { width: '100%', height: '100%' },
  featuredBody: { padding: 16, gap: 10 },
  featuredTitle: { fontSize: 20, fontFamily: fontFamily.black, textAlign: 'right' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    minHeight: 44,
    paddingVertical: 10,
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 15, fontFamily: fontFamily.extrabold },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 16 },
  statTile: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 20, fontFamily: fontFamily.black },
  statLabel: { fontSize: 12, fontFamily: fontFamily.semibold },

  // Filters
  filterRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 18 },
  filterChip: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: { fontSize: 13, fontFamily: fontFamily.bold },

  // Shared chips and meta
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontFamily: fontFamily.extrabold },
  infoChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, maxWidth: 160 },
  metaStack: { gap: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  metaText: { fontSize: 12, fontFamily: fontFamily.regular },

  // Tournament list cards
  tournamentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  tournamentThumb: {
    width: 72,
    height: 72,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tournamentImage: { width: '100%', height: '100%' },
  tournamentBody: { flex: 1, gap: 6 },
  tournamentTitle: { fontSize: 15, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  tournamentArrow: { width: 28, alignItems: 'center' },

  // Results
  resultCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  resultTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  teamSide: { flex: 1, alignItems: 'center', gap: 6 },
  teamLogo: { width: 44, height: 44, borderRadius: 22 },
  teamLogoFallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  teamName: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'center' },
  scoreBox: { minWidth: 72, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, alignItems: 'center' },
  scoreText: { fontSize: 18, fontFamily: fontFamily.black },

  emptyBox: { borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', padding: 20, alignItems: 'center' },
  emptyText: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
});

function DiscoveryCard({
  t,
  colors,
  onPress,
}: {
  t: PublicTournamentItem;
  colors: Colors;
  onPress: () => void;
}): React.JSX.Element {
  const logo = resolveImageUrl(t.logo_url);
  const reg = registrationLabel(t);
  const teams = teamsLine(t);
  const dateLine = t.start_date ? formatDay(t.start_date) : null;
  const regActive = t.status === 'in_progress' || isRegistrationOpen(t);
  return (
    <TouchableOpacity
      style={[ds.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={t.name}
    >
      <View style={[ds.logoBox, { backgroundColor: colors.bgMuted }]}>
        {logo ? (
          <Image source={{ uri: logo }} style={ds.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
        ) : (
          <Trophy size={20} color={colors.textMuted} />
        )}
      </View>
      <View style={ds.cardBody}>
        <Text style={[ds.cardTitle, { color: colors.text }]} numberOfLines={1}>
          {t.name}
        </Text>
        {[t.location, dateLine].filter(Boolean).length > 0 ? (
          <View style={ds.metaRow}>
            <MapPin size={12} color={colors.textMuted} />
            <Text style={[ds.cardMeta, { color: colors.textMuted }]} numberOfLines={1}>
              {[t.location, dateLine].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : null}
        {teams ? (
          <View style={ds.metaRow}>
            <Users size={12} color={colors.textMuted} />
            <Text style={[ds.cardMeta, { color: colors.textMuted }]}>{teams}</Text>
          </View>
        ) : null}
      </View>
      {reg ? (
        <View style={[ds.regPill, { backgroundColor: regActive ? colors.primary : colors.bgMuted }]}>
          <Text style={[ds.regText, { color: regActive ? colors.charcoal : colors.textMuted }]}>{reg}</Text>
        </View>
      ) : (
        <ChevronLeft size={18} color={colors.textMuted} />
      )}
    </TouchableOpacity>
  );
}

const ds = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 32 },
  searchBar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 12 },
  filterRow: { flexDirection: 'row-reverse', gap: 8, paddingVertical: 2 },
  filterChip: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14 },
  filterText: { fontSize: 13, fontFamily: fontFamily.bold },
  centerBox: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: fontFamily.semibold, textAlign: 'center' },
  retryBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  retryText: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  featured: { borderRadius: 18, overflow: 'hidden' },
  featuredCover: { width: '100%', height: 150 },
  featuredBody: { padding: 14, gap: 6 },
  featuredTop: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  featuredBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  featuredBadgeText: { fontSize: 12, fontFamily: fontFamily.bold },
  featuredReg: { fontSize: 12, fontFamily: fontFamily.bold },
  featuredTitle: { fontSize: 18, fontFamily: fontFamily.black, textAlign: 'right' },
  featuredMeta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
  card: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
  logoBox: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 40, height: 40 },
  cardBody: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 15, fontFamily: fontFamily.bold, textAlign: 'right' },
  cardMeta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right', flexShrink: 1 },
  metaRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  regPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  regText: { fontSize: 11, fontFamily: fontFamily.bold },
});
