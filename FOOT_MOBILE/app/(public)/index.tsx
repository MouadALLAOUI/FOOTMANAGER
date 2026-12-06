import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, ChevronLeft, Clock, Flame, MapPin, Newspaper, Shield, Trophy, Users } from '@/components/icons';

import { ActionCategoryCards } from '@/components/home/ActionCategoryCards';
import { useTheme } from '@/theme/ThemeProvider';
import { useQuery } from '@tanstack/react-query';
import { get } from '@/api/client';

import { usePublicTournaments, useLiveTournamentMatches } from '@/api/publicTournaments';
import { usePublicMatches } from '@/api/matches';
import { useLiveMatches, type LiveMatch } from '@/api/liveMatches';
import { StadiumCard, type StadiumData } from '@/components/stadium/StadiumCard';
import { resolveImageUrl } from '@/utils/image';

export default function PublicHomeScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  // Lime text fails contrast on light surfaces; use it only on dark ones.
  const accentText = isDark ? colors.primary : colors.text;

  // Fetch home summary data from API
  const { data: homeData } = useQuery({
    queryKey: ['public', 'home'],
    queryFn: async () => {
      try {
        const res = await get<any>('/v1/home');
        return res?.data || res;
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
  });

  // Fetch tournaments
  const { data: tournamentsResponse } = usePublicTournaments();
  const tournaments = Array.isArray(tournamentsResponse?.data) ? tournamentsResponse.data : [];
  const activeTournament = tournaments.find((t) => t.status === 'in_progress') || tournaments[0];

  // Live matches from the public live feed (empty list hides the section)
  const { data: liveFeedResponse } = useLiveMatches();
  const liveFeed: LiveMatch[] = Array.isArray(liveFeedResponse?.data) ? liveFeedResponse.data : [];

  // Fetch live and today's matches
  const { data: liveData } = useLiveTournamentMatches();
  const todayLiveMatch = liveData?.data?.live?.[0] || liveData?.data?.next || liveData?.data?.upcoming?.[0];

  // Public challenges/matches
  const { data: matchesResponse } = usePublicMatches();
  const challenges = homeData?.latest_matches?.length ? homeData.latest_matches : matchesResponse?.data || [];
  const primaryChallenge = challenges[0];

  // Nearby stadiums from homeData. Only real values: no invented city, distance or availability.
  const nearbyStadiums: StadiumData[] = Array.isArray(homeData?.top_stadiums)
    ? homeData.top_stadiums.map((s: any) => ({
        id: s.id,
        name: s.name,
        city: s.city ?? null,
        image: s.cover_image_url ?? null,
        distanceKm: s.distance ?? null,
        isAvailable: typeof s.is_available === 'boolean' ? s.is_available : null,
      }))
    : [];

  const sectionTitleStyle = [styles.sectionTitle, { color: colors.text }];

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Hero: one idea and one action */}
        <View style={[styles.hero, { backgroundColor: colors.charcoal }]}>
          <Text style={[styles.heroTitle, { color: colors.textOnDark }]}>احجز ملعبك وتحدَّ فريقك</Text>
          <Text style={[styles.heroSubtitle, { color: colors.textOnDark }]}>
            الملاعب والتحديات والبطولات في مكان واحد.
          </Text>
          <TouchableOpacity
            style={[styles.heroCta, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(public)/stadiums' as any)}
            activeOpacity={0.88}
            accessibilityRole="button"
          >
            <Text style={[styles.heroCtaText, { color: colors.textOnPrimary }]}>احجز ملعباً</Text>
            <ChevronLeft size={18} color={colors.textOnPrimary} />
          </TouchableOpacity>
        </View>

        {/* Quick actions */}
        <ActionCategoryCards />

        {/* Live now: shown only when the live feed has a match */}
        {liveFeed.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={sectionTitleStyle}>مباشر الآن</Text>
              <TouchableOpacity onPress={() => router.push('/(public)/live' as any)} accessibilityRole="button">
                <Text style={[styles.seeAll, { color: accentText }]}>عرض الكل</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push(`/(public)/live/${liveFeed[0].id}` as any)}
              activeOpacity={0.88}
              accessibilityRole="button"
            >
              <View style={styles.matchupRow}>
                <Text style={[styles.matchTeam, { color: colors.text }]} numberOfLines={1}>
                  {liveFeed[0].home_team.name ?? '—'}
                </Text>
                <View style={[styles.vsCircle, { backgroundColor: colors.bgMuted, borderColor: colors.border }]}>
                  <Text style={[styles.vsText, { color: colors.text }]}>
                    {liveFeed[0].score.home ?? 0} - {liveFeed[0].score.away ?? 0}
                  </Text>
                </View>
                <Text style={[styles.matchTeam, { color: colors.text }]} numberOfLines={1}>
                  {liveFeed[0].away_team.name ?? '—'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Open challenge */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={sectionTitleStyle}>تحدٍّ مفتوح</Text>
            <TouchableOpacity onPress={() => router.push('/(public)/challenges' as any)} accessibilityRole="button">
              <Text style={[styles.seeAll, { color: accentText }]}>عرض الكل</Text>
            </TouchableOpacity>
          </View>

          {primaryChallenge ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardTopRow}>
                <View style={[styles.pill, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.pillText, { color: colors.textOnPrimary }]}>
                    {primaryChallenge.status === 'open' ? 'تحدٍّ مفتوح' : 'مباراة قادمة'}
                  </Text>
                </View>
                {primaryChallenge.stadium?.name || primaryChallenge.custom_terrain_name ? (
                  <View style={styles.metaRow}>
                    <MapPin size={12} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                      {primaryChallenge.stadium?.name || primaryChallenge.custom_terrain_name}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.matchupRow}>
                <TeamCol
                  name={primaryChallenge.host_team?.name || 'فريق التحدي'}
                  logoUrl={primaryChallenge.host_team?.logo_url}
                  color={colors}
                />
                <View style={[styles.vsCircle, { backgroundColor: colors.bgMuted, borderColor: colors.border }]}>
                  <Text style={[styles.vsText, { color: colors.text }]}>ضد</Text>
                </View>
                <TeamCol
                  name={primaryChallenge.opponent_team?.name || 'في انتظار منافس'}
                  logoUrl={primaryChallenge.opponent_team?.logo_url}
                  color={colors}
                />
              </View>

              {primaryChallenge.match_datetime ? (
                <View style={styles.timeRow}>
                  <View style={styles.metaRow}>
                    <Clock size={12} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {new Date(primaryChallenge.match_datetime).toLocaleTimeString('ar-MA', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Calendar size={12} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {new Date(primaryChallenge.match_datetime).toLocaleDateString('ar-MA', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push(`/(public)/challenges/${primaryChallenge.id}` as any)}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <Flame size={18} color={colors.textOnPrimary} />
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>قبول التحدي</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push('/(public)/challenges' as any)}
              activeOpacity={0.88}
              accessibilityRole="button"
            >
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                لا يوجد تحدٍّ مفتوح حالياً. كن أول من ينشئ تحدياً!
              </Text>
              <View style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                <Flame size={18} color={colors.textOnPrimary} />
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>إنشاء تحدٍّ جديد</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Nearby stadiums: hidden when there is nothing real to show */}
        {nearbyStadiums.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={sectionTitleStyle}>ملاعب قريبة منك</Text>
              <TouchableOpacity onPress={() => router.push('/(public)/stadiums' as any)} accessibilityRole="button">
                <Text style={[styles.seeAll, { color: accentText }]}>عرض الكل</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stadiumsRow}
            >
              {nearbyStadiums.map((stadium) => (
                <StadiumCard key={stadium.id} stadium={stadium} compact />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* News entry: a link only, the feed loads on its own screen */}
        <TouchableOpacity
          style={[styles.card, styles.newsEntry, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.push('/(public)/news' as any)}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="الأخبار"
        >
          <View style={[styles.trophyBadge, { backgroundColor: colors.primaryMuted }]}>
            <Newspaper size={24} color={accentText} />
          </View>
          <View style={styles.tournamentText}>
            <Text style={[styles.tournamentName, { color: colors.text }]}>الأخبار</Text>
            <Text style={[styles.metaText, { color: colors.textMuted }]}>آخر أخبار البطولات</Text>
          </View>
          <ChevronLeft size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Active tournament: hidden when there is none */}
        {activeTournament ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={sectionTitleStyle}>البطولة الجارية</Text>
              <TouchableOpacity onPress={() => router.push('/(public)/tournaments' as any)} accessibilityRole="button">
                <Text style={[styles.seeAll, { color: accentText }]}>عرض الكل</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.tournamentRow}>
                <View style={[styles.trophyBadge, { backgroundColor: colors.primaryMuted }]}>
                  <Trophy size={24} color={accentText} />
                </View>
                <View style={styles.tournamentText}>
                  <Text style={[styles.tournamentName, { color: colors.text }]} numberOfLines={2}>
                    {activeTournament.name}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {activeTournament.status === 'in_progress' ? 'جارية حالياً' : 'مفتوحة للتسجيل'}
                    </Text>
                    {activeTournament.teams_count != null ? (
                      <>
                        <Users size={12} color={colors.textMuted} />
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          {activeTournament.teams_count} فرق
                        </Text>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push(`/(public)/tournaments/${activeTournament.id}` as any)}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>عرض البطولة</Text>
                <ChevronLeft size={16} color={colors.textOnPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Today's match: hidden when there is none */}
        {todayLiveMatch ? (
          <View style={[styles.section, { marginBottom: 24 }]}>
            <View style={styles.sectionHeader}>
              <Text style={sectionTitleStyle}>مباراة اليوم</Text>
              <TouchableOpacity onPress={() => router.push('/(public)/tournaments' as any)} accessibilityRole="button">
                <Text style={[styles.seeAll, { color: accentText }]}>عرض الكل</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {todayLiveMatch.tournament?.name ? (
                <Text style={[styles.metaText, { color: colors.textMuted }]}>{todayLiveMatch.tournament.name}</Text>
              ) : null}
              <View style={styles.matchupRow}>
                <Text style={[styles.matchTeam, { color: colors.text }]} numberOfLines={1}>
                  {todayLiveMatch.home_team?.name ?? '—'}
                </Text>
                <View style={[styles.vsCircle, { backgroundColor: colors.bgMuted, borderColor: colors.border }]}>
                  <Text style={[styles.vsText, { color: colors.text }]}>
                    {todayLiveMatch.home_score != null
                      ? `${todayLiveMatch.home_score} - ${todayLiveMatch.away_score ?? 0}`
                      : 'ضد'}
                  </Text>
                </View>
                <Text style={[styles.matchTeam, { color: colors.text }]} numberOfLines={1}>
                  {todayLiveMatch.away_team?.name ?? '—'}
                </Text>
              </View>
              {todayLiveMatch.scheduled_at ? (
                <View style={styles.metaRow}>
                  <Clock size={12} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>
                    {new Date(todayLiveMatch.scheduled_at).toLocaleTimeString('ar-MA', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function TeamCol({
  name,
  logoUrl,
  color,
}: {
  name: string;
  logoUrl?: string | null;
  color: { text: string; textMuted: string; bgMuted: string; border: string };
}): React.JSX.Element {
  const resolved = logoUrl ? resolveImageUrl(logoUrl) : null;
  return (
    <View style={styles.teamCol}>
      {resolved ? (
        <Image source={{ uri: resolved }} style={styles.teamLogo} resizeMode="cover" />
      ) : (
        <View style={[styles.teamLogo, styles.teamLogoFallback, { backgroundColor: color.bgMuted, borderColor: color.border }]}>
          <Shield size={22} color={color.textMuted} />
        </View>
      )}
      <Text style={[styles.teamName, { color: color.text }]} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  hero: { marginHorizontal: 16, marginTop: 16, borderRadius: 12, padding: 20, gap: 8 },
  heroTitle: { fontSize: 26, lineHeight: 34, fontFamily: fontFamily.black, textAlign: 'right' },
  heroSubtitle: { fontSize: 14, lineHeight: 22, fontFamily: fontFamily.regular, textAlign: 'right', opacity: 0.85 },
  heroCta: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    minHeight: 44,
  },
  heroCtaText: { fontSize: 15, fontFamily: fontFamily.extrabold },

  section: { marginHorizontal: 16, marginTop: 22 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  newsEntry: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 22 },
  sectionTitle: { fontSize: 18, fontFamily: fontFamily.black },
  seeAll: { fontSize: 13, fontFamily: fontFamily.bold },

  stadiumsRow: { gap: 12, paddingEnd: 16 },

  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 12 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontFamily: fontFamily.extrabold },

  matchupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  teamCol: { flex: 1, alignItems: 'center', gap: 6 },
  teamLogo: { width: 56, height: 56, borderRadius: 28 },
  teamLogoFallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  teamName: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'center' },
  vsCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: { fontSize: 13, fontFamily: fontFamily.black },
  matchTeam: { flex: 1, fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'center' },

  timeRow: { flexDirection: 'row', gap: 16, justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontFamily: fontFamily.regular },

  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 12,
    minHeight: 44,
  },
  primaryBtnText: { fontSize: 15, fontFamily: fontFamily.extrabold },

  tournamentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  trophyBadge: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tournamentText: { flex: 1, gap: 4 },
  tournamentName: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },

  emptyText: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
});
