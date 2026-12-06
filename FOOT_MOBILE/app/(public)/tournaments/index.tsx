import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { LiveDot } from '@/components/ui/LiveDot';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, ChevronLeft, Search, Shield, SlidersHorizontal, Trophy, X } from '@/components/icons';

import { SignatureHero } from '@/components/ui/SignatureHero';
import { TournamentCover } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import {
  usePublicTournaments,
  useLiveTournamentMatches,
  type PublicTournamentItem,
} from '@/api/publicTournaments';
import { resolveImageUrl } from '@/utils/image';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';
import { TournamentCard } from '@/components/tournament/TournamentCard';
import { TournamentFilterSheet } from '@/components/tournament/TournamentFilterSheet';
import {
  DEFAULT_FILTERS,
  FORMAT_LABELS,
  activeFilterCount,
  byRegistrationEndAsc,
  byStartAsc,
  formatDay,
  isRegistrationOpen,
  isUpcoming,
  matchesDate,
  matchesStatus,
  registrationLabel,
  teamsLine,
  todayIso,
  type TournamentFilters,
} from '@/components/tournament/tournamentData';
import { tr } from '@/i18n/tr';

export default function TournamentsListScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const [filters, setFilters] = useState<TournamentFilters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  // bumped on every open, so the sheet's draft starts from the applied filters
  const [sheetRun, setSheetRun] = useState(0);
  const [searchText, setSearchText] = useState('');

  const { data: tournamentsResponse, isLoading, isError, refetch } = usePublicTournaments();
  const all: PublicTournamentItem[] = useMemo(
    () => (Array.isArray(tournamentsResponse?.data) ? tournamentsResponse.data : []),
    [tournamentsResponse],
  );

  const { data: liveMatchesData } = useLiveTournamentMatches();
  const liveList = Array.isArray(liveMatchesData?.data?.live) ? liveMatchesData.data.live : [];
  const upcomingList = Array.isArray(liveMatchesData?.data?.upcoming) ? liveMatchesData.data.upcoming : [];
  const recentResults = liveList.length ? liveList : upcomingList.slice(0, 3);

  const today = todayIso();
  const query = searchText.trim().toLowerCase();
  const filterCount = activeFilterCount(filters);

  // Filter options come from the data itself: only cities and formats that exist are offered.
  const locations = useMemo(
    () => [...new Set(all.map((t) => t.location?.trim()).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'ar')),
    [all],
  );
  const formats = useMemo(
    () => Object.keys(FORMAT_LABELS).filter((key) => all.some((t) => t.tournament_format === key)),
    [all],
  );

  // Search: tournament name and city (the fields the list carries).
  const pool = all.filter(
    (t) =>
      (!query || t.name.toLowerCase().includes(query) || (t.location ?? '').toLowerCase().includes(query)) &&
      matchesStatus(t, filters.status, today) &&
      (!filters.location || t.location === filters.location) &&
      (!filters.format || t.tournament_format === filters.format) &&
      matchesDate(t, filters.date, today),
  );

  // Featured: derived from real status and dates, shown only on the unfiltered view.
  const isDefaultView = !query && filterCount === 0;
  const featuredPool = all.filter((t) => t.status === 'in_progress')[0]
    ?? [...all.filter(isRegistrationOpen)].sort(byRegistrationEndAsc)[0]
    ?? [...all.filter((t) => isUpcoming(t, today))].sort(byStartAsc)[0]
    ?? null;
  const featured = isDefaultView ? featuredPool : null;
  const featuredLabel = featured ? registrationLabel(featured) : null;

  // Sections never repeat a tournament: the featured one and each status group are kept apart.
  const rest = pool.filter((t) => t.id !== featured?.id);
  const registration = rest.filter(isRegistrationOpen).sort(byRegistrationEndAsc);
  const ongoing = rest.filter((t) => t.status === 'in_progress');
  const upcoming = rest.filter((t) => isUpcoming(t, today)).sort(byStartAsc);
  const completed = rest.filter((t) => t.status === 'completed');

  const hasAnything = all.length > 0;
  const nothingToShow = !featured && registration.length + ongoing.length + upcoming.length + completed.length === 0;
  const openTournament = (id: number) => router.push(`/(public)/tournaments/${id}` as never);

  const clearAll = () => {
    setSearchText('');
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <View style={[ds.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={ds.scrollContent}>
        <SignatureHero size="large" title={tr('البطولات')} subtitle={tr('اكتشف المنافسات وكن جزءاً من التحدي')} art="tournaments" style={ds.hero} />

        {/* Compact search with the filter button beside it. Filters stay hidden until asked for. */}
        <View style={ds.searchRow}>
          <View style={[ds.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Search size={20} color={colors.textMuted} />
            <TextInput
              style={[ds.searchInput, { color: colors.text, fontFamily: fontFamily.semibold }]}
              placeholder={tr('ابحث عن بطولة أو مدينة...')}
              placeholderTextColor={colors.textMuted}
              value={searchText}
              onChangeText={setSearchText}
              textAlign="right"
              returnKeyType="search"
              accessibilityLabel={tr('ابحث عن بطولة أو مدينة')}
            />
            {searchText ? (
              <Pressable onPress={() => setSearchText('')} accessibilityRole="button" accessibilityLabel={tr('مسح البحث')} hitSlop={8}>
                <X size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => {
              setSheetRun((n) => n + 1);
              setSheetOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={tr('الفلاتر')}
            style={[
              ds.filterBtn,
              { backgroundColor: filterCount > 0 ? colors.primary : colors.surface, borderColor: colors.border },
            ]}
          >
            <SlidersHorizontal size={20} color={filterCount > 0 ? colors.charcoal : colors.text} />
            {filterCount > 0 ? (
              <View style={[ds.filterCount, { backgroundColor: colors.charcoal }]}>
                <Text style={[ds.filterCountText, { color: colors.primary }]}>{filterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <TournamentFilterSheet
          key={sheetRun}
          visible={sheetOpen}
          applied={filters}
          locations={locations}
          formats={formats}
          onApply={(next) => {
            setFilters(next);
            setSheetOpen(false);
          }}
          onClose={() => setSheetOpen(false)}
        />

        {isLoading ? (
          <View style={ds.centerBox}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isError ? (
          <View style={ds.centerBox}>
            <Text style={[ds.emptyText, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل البطولات'))}</Text>
            <Pressable onPress={() => void refetch()} accessibilityRole="button" style={ds.retryBtn}>
              <Text style={[ds.retryText, { color: colors.text }]}>{tr(tr('إعادة المحاولة'))}</Text>
            </Pressable>
          </View>
        ) : !hasAnything ? (
          <EmptyBox text={tr('لا توجد بطولات معروضة حالياً')} colors={colors} />
        ) : nothingToShow ? (
          <View style={ds.section}>
            <EmptyBox text={tr('لا توجد بطولات تطابق بحثك أو فلاترك')} colors={colors} />
            {filterCount > 0 || query ? (
              <Pressable onPress={clearAll} accessibilityRole="button" style={[ds.clearBtn, { borderColor: colors.border }]}>
                <Text style={[ds.clearText, { color: colors.text }]}>{tr(tr('مسح الفلاتر والبحث'))}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            {/* 1. Featured: one tournament, its own picture and logo, the action to open it */}
            {featured ? (
              <View style={ds.section}>
                <SectionTitleBanner title={tr('البطولة المميزة')} Icon={Trophy} />
                <View style={[ds.featured, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Pressable
                    onPress={() => openTournament(featured.id)}
                    accessibilityRole="button"
                    accessibilityLabel={featured.name}
                  >
                    <View style={ds.featuredCover}>
                      <TournamentCover id={featured.id} cover={featured.cover_url} logo={featured.logo_url} />
                    </View>
                    <View style={ds.featuredBody}>
                      <View style={ds.featuredTop}>
                        <View style={[ds.featuredBadge, { backgroundColor: colors.primary }]}>
                          <Text style={[ds.featuredBadgeText, { color: colors.charcoal }]}>{tr(tr('مميزة'))}</Text>
                        </View>
                        {featuredLabel ? <Text style={[ds.featuredReg, { color: colors.textMuted }]}>{featuredLabel}</Text> : null}
                      </View>
                      <Text style={[ds.featuredTitle, { color: colors.text }]} numberOfLines={2}>
                        {featured.name}
                      </Text>
                      {[featured.location, featured.start_date ? formatDay(featured.start_date) : null, teamsLine(featured)]
                        .filter(Boolean)
                        .map((line) => (
                          <Text key={line as string} style={[ds.featuredMeta, { color: colors.textMuted }]} numberOfLines={1}>
                            {line}
                          </Text>
                        ))}
                      <View style={[ds.primaryBtn, { backgroundColor: colors.primary }]}>
                        <Text style={[ds.primaryBtnText, { color: colors.charcoal }]}>{tr(tr('اكتشف البطولة'))}</Text>
                        <ChevronLeft size={16} color={colors.charcoal} />
                      </View>
                    </View>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* 2. Registration open */}
            {registration.length > 0 ? (
              <Section title={tr('التسجيل مفتوح')} colors={colors}>
                {registration.map((t) => (
                  <TournamentCard key={t.id} t={t} onPress={() => openTournament(t.id)} />
                ))}
              </Section>
            ) : null}

            {/* 3. Ongoing */}
            {ongoing.length > 0 ? (
              <Section title={tr('البطولات الجارية')} colors={colors}>
                {ongoing.map((t) => (
                  <TournamentCard key={t.id} t={t} onPress={() => openTournament(t.id)} />
                ))}
              </Section>
            ) : null}

            {/* 4. Upcoming */}
            {upcoming.length > 0 ? (
              <Section title={tr('بطولات قادمة')} colors={colors}>
                {upcoming.map((t) => (
                  <TournamentCard key={t.id} t={t} onPress={() => openTournament(t.id)} />
                ))}
              </Section>
            ) : null}

            {/* 5. Completed */}
            {completed.length > 0 ? (
              <Section title={tr('بطولات منتهية')} colors={colors}>
                {completed.map((t) => (
                  <TournamentCard key={t.id} t={t} onPress={() => openTournament(t.id)} />
                ))}
              </Section>
            ) : null}

            {/* Recent results: only on the unfiltered view */}
            {isDefaultView && recentResults.length > 0 ? (
              <Section title={tr('آخر النتائج')} colors={colors}>
                {recentResults.map((m, idx) => {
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
                          {isLive ? <LiveDot color={colors.textOnPrimary} size={6} /> : null}
                          <Text style={[styles.pillText, { color: isLive ? colors.textOnPrimary : colors.textMuted }]}>
                            {isLive ? tr('مباشر') : tr('مباراة')}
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
                })}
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
    <View style={ds.section}>
      <SectionTitleBanner title={title} Icon={Trophy} />
      <View style={ds.sectionBody}>{children}</View>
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
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  resultCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  resultTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontFamily: fontFamily.extrabold },
  metaText: { fontSize: 12, fontFamily: fontFamily.regular },
  teamSide: { flex: 1, alignItems: 'center', gap: 6 },
  teamLogo: { width: 44, height: 44, borderRadius: 22 },
  teamLogoFallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  teamName: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'center' },
  scoreBox: { minWidth: 72, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, alignItems: 'center' },
  scoreText: { fontSize: 18, fontFamily: fontFamily.black },
  emptyBox: { borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', padding: 20, alignItems: 'center' },
  emptyText: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
});

const ds = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  hero: { marginHorizontal: -16, marginTop: -16 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 14 },
  searchBar: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 10 },
  filterBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 12 },
  filterCount: { position: 'absolute', top: -6, end: -6, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  filterCountText: { fontSize: 11, fontFamily: fontFamily.black },
  section: { marginHorizontal: 16, marginTop: 22, gap: 12 },
  sectionBody: { gap: 12 },
  centerBox: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: fontFamily.semibold, textAlign: 'center' },
  retryBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  retryText: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  clearBtn: { minHeight: 46, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, alignSelf: 'center' },
  clearText: { fontSize: 14, fontFamily: fontFamily.bold },
  featured: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  featuredCover: { width: '100%', height: 150 },
  featuredBody: { padding: 14, gap: 6 },
  featuredTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  featuredBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  featuredBadgeText: { fontSize: 12, fontFamily: fontFamily.bold },
  featuredReg: { fontSize: 12, fontFamily: fontFamily.bold },
  featuredTitle: { fontSize: 18, fontFamily: fontFamily.black, textAlign: 'right' },
  featuredMeta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, borderRadius: 999, marginTop: 6 },
  primaryBtnText: { fontSize: 14, fontFamily: fontFamily.extrabold },
});
