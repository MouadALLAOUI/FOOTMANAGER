import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, ChevronLeft, Clock, Flame, MapPin, Radio, Shield, Trophy, Users } from '@/components/icons';
import { Art } from '@/components/art/Art';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';
import { layout, radius, spacing } from '@/theme/spacing';

import { QuickActionGrid } from '@/components/home/QuickActionGrid';
import { useTheme } from '@/theme/ThemeProvider';
import { useQuery } from '@tanstack/react-query';
import { get } from '@/api/client';

import { usePublicTournaments, useLiveTournamentMatches } from '@/api/publicTournaments';
import { usePublicMatches } from '@/api/matches';
import { useLiveMatches, type LiveMatch } from '@/api/liveMatches';
import { StadiumCard, type StadiumData } from '@/components/stadium/StadiumCard';
import { resolveImageUrl } from '@/utils/image';
import { SignatureHero } from '@/components/ui/SignatureHero';
import { AdSlot } from '@/components/home/AdSlot';
import { tr } from '@/i18n/tr';

export default function PublicHomeScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  // Lime icons fail contrast on light surfaces; use lime ink only on dark ones.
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

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <SignatureHero size="large" title={tr('الرئيسية')} art="home" />

        {/* one idea and one action: a light card that belongs to the hero above it */}
        <View style={[styles.card, styles.promo, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.promoWords}>
            <Text style={[styles.promoTitle, { color: colors.text }]}>{tr(tr('احجز ملعبك الآن'))}</Text>
            <Text style={[styles.promoText, { color: colors.textMuted }]}>{tr(tr('الملاعب والتحديات والبطولات في مكان واحد.'))}</Text>
            <TouchableOpacity
              style={[styles.promoCta, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/(public)/stadiums' as any)}
              activeOpacity={0.88}
              accessibilityRole="button"
            >
              <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>{tr(tr('احجز ملعباً'))}</Text>
              <ChevronLeft size={18} color={colors.textOnPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.promoArt}>
            <Art scene="pitch" ink={{ fg: colors.text, accent: colors.primary, mute: colors.primary, bg: colors.surface }} />
          </View>
        </View>

        <AdSlot placement="HOME_TOP_BANNER" />

        {/* Quick actions */}
        <QuickActionGrid />

        {/* Live now: shown only when the live feed has a match */}
        {liveFeed.length > 0 ? (
          <View style={styles.section}>
            <SectionTitleBanner title={tr('مباشر الآن')} Icon={Radio} onSeeAll={() => router.push('/(public)/live' as any)} />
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
            <SectionTitleBanner title={tr('تحدٍّ مفتوح')} Icon={Flame} onSeeAll={() => router.push('/(public)/challenges' as any)} />

          {primaryChallenge ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardTopRow}>
                <View style={[styles.pill, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.pillText, { color: colors.textOnPrimary }]}>
                    {primaryChallenge.status === 'open' ? tr('تحدٍّ مفتوح') : tr('مباراة قادمة')}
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
                  name={primaryChallenge.host_team?.name || tr('فريق التحدي')}
                  logoUrl={primaryChallenge.host_team?.logo_url}
                  color={colors}
                />
                <View style={[styles.vsCircle, { backgroundColor: colors.bgMuted, borderColor: colors.border }]}>
                  <Text style={[styles.vsText, { color: colors.text }]}>{tr(tr('ضد'))}</Text>
                </View>
                <TeamCol
                  name={primaryChallenge.opponent_team?.name || tr('في انتظار منافس')}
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
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>{tr(tr('قبول التحدي'))}</Text>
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
                {tr('لا يوجد تحدٍّ مفتوح حالياً. كن أول من ينشئ تحدياً!')}
              </Text>
              <View style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                <Flame size={18} color={colors.textOnPrimary} />
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>{tr(tr('إنشاء تحدٍّ جديد'))}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Nearby stadiums: hidden when there is nothing real to show */}
        {nearbyStadiums.length > 0 ? (
          <View style={styles.section}>
            <SectionTitleBanner title={tr('ملاعب قريبة منك')} Icon={MapPin} onSeeAll={() => router.push('/(public)/stadiums' as any)} />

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

        {/* Active tournament: hidden when there is none */}
        {activeTournament ? (
          <View style={styles.section}>
            <SectionTitleBanner title={tr('البطولة الجارية')} Icon={Trophy} onSeeAll={() => router.push('/(public)/tournaments' as any)} />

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
                      {activeTournament.status === 'in_progress' ? tr('جارية حالياً') : tr('مفتوحة للتسجيل')}
                    </Text>
                    {activeTournament.teams_count != null ? (
                      <>
                        <Users size={12} color={colors.textMuted} />
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          {tr('{0} فرق', [activeTournament.teams_count])}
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
                <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>{tr(tr('عرض البطولة'))}</Text>
                <ChevronLeft size={16} color={colors.textOnPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Today's match: hidden when there is none */}
        {todayLiveMatch ? (
          <View style={[styles.section, { marginBottom: 24 }]}>
            <SectionTitleBanner title={tr('مباراة اليوم')} Icon={Calendar} onSeeAll={() => router.push('/(public)/tournaments' as any)} />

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
                      : tr('ضد')}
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

  promo: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 150, borderRadius: 20, marginHorizontal: layout.screenPadding, marginTop: 12 },
  promoWords: { flex: 1, gap: spacing.sm, alignItems: 'flex-start' },
  promoTitle: { fontSize: 23, lineHeight: 34, fontFamily: fontFamily.black },
  promoText: { fontSize: 13.5, lineHeight: 21, fontFamily: fontFamily.regular },
  promoCta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderRadius: radius.full, paddingHorizontal: 20, minHeight: 46, marginTop: spacing.xs },
  promoArt: { width: 112, height: 96 },

  section: { marginHorizontal: layout.screenPadding, marginTop: spacing.lg },
  newsEntry: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: layout.screenPadding, marginTop: spacing.lg },

  stadiumsRow: { gap: 12, paddingEnd: 16 },

  card: { borderRadius: 16, borderWidth: 1, padding: spacing.md, gap: 12 },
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
  trophyBadge: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tournamentText: { flex: 1, gap: 4 },
  tournamentName: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },

  emptyText: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
});
