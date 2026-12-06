import { LiveDot } from '@/components/ui/LiveDot';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, ChevronLeft, Clock, Info, Layers, MapPin, Trophy, Users, type LucideIcon } from '@/components/icons';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';

import {
  useTournamentBracket,
  useTournamentDetail,
  useTournamentFixtures,
  useTournamentStandings,
  useTournamentTeams,
  type TournamentFixtureItem,
} from '@/api/publicTournaments';
import { JoinRequestCard } from '@/components/tournament/JoinRequestCard';
import { SponsorsStrip } from '@/components/tournament/SponsorsStrip';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { TournamentCover } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

type Tab = 'matches' | 'standings' | 'teams' | 'results';

const TABS: { key: Tab; label: string }[] = [
  { key: 'matches', label: 'المباريات' },
  { key: 'standings', label: 'الترتيب' },
  { key: 'teams', label: 'الفرق' },
  { key: 'results', label: 'النتائج' },
];

function formatDayLong(value: string): string {
  return new Date(value).toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'short' });
}

function formatDayShort(value: string): string {
  return new Date(value).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' });
}

function isFinishedFixture(f: TournamentFixtureItem): boolean {
  return (
    f.status === 'finished' ||
    f.status === 'completed' ||
    f.match?.status === 'finished' ||
    (f.match?.home_score != null && f.match?.away_score != null)
  );
}

const FORMAT_LABELS: Record<string, string> = {
  groups_knockout: 'مجموعات ثم إقصاء',
  knockout: 'إقصاء مباشر',
  league: 'دوري',
};

function scoreOf(f: TournamentFixtureItem): { home: number | null; away: number | null } {
  return {
    home: f.match?.home_score ?? f.home_score ?? null,
    away: f.match?.away_score ?? f.away_score ?? null,
  };
}

// Shows "-" instead of an invented score when the API has none.
function formatScore(home: number | null, away: number | null): string {
  return `${home ?? '-'} - ${away ?? '-'}`;
}

const helperStyles = StyleSheet.create({
  factTile: { flexBasis: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 10 },
  factIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, gap: 2, alignItems: 'flex-start' },
  factLabel: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'right', alignSelf: 'stretch' },
  factValue: { fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right', alignSelf: 'stretch' },
  emptyCard: { alignItems: 'center', gap: 10, padding: 24, borderRadius: 16, borderWidth: 1 },
  emptyText: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'center' },
});

// One fact of the information grid: a lime icon, a small label, the value the API gave.
function FactTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[helperStyles.factTile, { backgroundColor: colors.bgMuted }]}>
      <View style={[helperStyles.factIcon, { backgroundColor: colors.primary }]}>
        <Icon size={16} color={colors.charcoal} />
      </View>
      <View style={helperStyles.factText}>
        <Text style={[helperStyles.factLabel, { color: colors.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[helperStyles.factValue, { color: colors.text }]} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function EmptyCard({ icon: Icon, text }: { icon: LucideIcon; text: string }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[helperStyles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Icon size={30} color={colors.textSubtle} />
      <Text style={[helperStyles.emptyText, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

export default function TournamentDetailScreen(): React.JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const accent = isDark ? colors.primary : colors.text;
  const [activeTab, setActiveTab] = useState<Tab>('matches');

  const { data: detailResponse, isLoading: isDetailLoading } = useTournamentDetail(params.id);
  const tournament = detailResponse?.data;

  const { data: fixturesResponse, isLoading: isFixturesLoading } = useTournamentFixtures(params.id);
  const fixtures = useMemo(() => fixturesResponse?.data ?? [], [fixturesResponse]);

  const { data: standingsResponse, isLoading: isStandingsLoading } = useTournamentStandings(params.id);
  const standingsGroups = standingsResponse?.data?.groups ?? [];

  const { data: teamsResponse, isLoading: isTeamsLoading } = useTournamentTeams(params.id);
  // The bracket link shows only when the tournament actually has knockout rounds.
  const { data: bracketResponse } = useTournamentBracket(params.id);
  const bracketRounds = Array.isArray(bracketResponse?.data) ? bracketResponse.data : [];
  const tournamentTeams = teamsResponse?.data ?? [];

  const upcomingMatches = fixtures.filter((f) => !isFinishedFixture(f));
  const finishedMatches = fixtures.filter(isFinishedFixture);

  // Only values the API returned: no invented location, dates, fee, format or counts.
  const title = tournament?.name ?? (isDetailLoading ? tr('جاري التحميل...') : '');
  const subtitle = [tournament?.category, tournament?.edition].filter(Boolean).join(' - ') || null;
  const locationText = [tournament?.location, tournament?.stadium?.name].filter(Boolean).join(' - ') || null;
  const datesText = tournament?.start_date
    ? `${tr('من')} ${formatDayShort(tournament.start_date)}${
        tournament.end_date
          ? tr(' إلى {0}', [new Date(tournament.end_date).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short', year: 'numeric' })])
          : ''
      }`
    : null;
  const teamsCount = tournament?.teams_count ?? (teamsResponse ? tournamentTeams.length : null);
  const teamsCountText = teamsCount != null ? tr('{0} فريق', [teamsCount]) : null;
  const formatText = tournament?.tournament_format
    ? (FORMAT_LABELS[tournament.tournament_format] ?? tournament.tournament_format)
    : null;
  const fee = tournament?.registration_fee != null ? Number(tournament.registration_fee) : null;
  const feeText = fee == null ? null : fee > 0 ? tr('{0} درهم / فريق', [fee]) : tr('مشاركة مجانية');
  const rulesText = tournament?.rules || null;
  const statusLabel =
    tournament?.status === 'in_progress'
      ? tr('جارية')
      : tournament?.status === 'finished' || tournament?.status === 'completed'
        ? tr('منتهية')
        : null;

  const styles = useMemo(() => createStyles(colors), [colors]);

  // Horizontal tab bar: the active tab has a lime indicator under it.
  const tabsSection = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabsRow}>
      {TABS.map((tab) => {
        const selected = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabButton}
            onPress={() => setActiveTab(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.key === 'teams' ? tr('الفرق ({0})', [tournamentTeams.length]) : tab.label}
            activeOpacity={0.85}
          >
            <Text style={[styles.tabButtonText, { color: selected ? colors.text : colors.textMuted }, selected && styles.tabButtonTextActive]}>
              {tab.key === 'teams' ? `${tab.label} (${tournamentTeams.length})` : tab.label}
            </Text>
            <View style={[styles.tabIndicator, { backgroundColor: selected ? colors.primary : 'transparent' }]} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  // Facts only where the API gave a value; organizer shown when the API names one.
  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    teamsCountText ? { icon: Users, label: tr('الفرق المشاركة'), value: teamsCountText } : null,
    datesText ? { icon: Calendar, label: tr('تاريخ البداية'), value: datesText } : null,
    formatText ? { icon: Layers, label: tr('نظام المسابقة'), value: formatText } : null,
    locationText ? { icon: MapPin, label: tr('المكان'), value: locationText } : null,
    tournament?.organizer?.name ? { icon: Trophy, label: tr('المنظم'), value: tournament.organizer.name } : null,
  ].filter((f): f is { icon: LucideIcon; label: string; value: string } => f !== null);

  return (
    <View style={[styles.screen]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Cover: the tournament's own image, or a neutral panel. No stock photo. */}
        <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.heroImage}>
            {/* the official logo is its own badge below, so the cover stays the organizer's artwork */}
            {tournament ? <TournamentCover id={tournament.id} cover={tournament.cover_url} withLogo={false} /> : null}
          </View>
          {tournament?.logo_url ? (
            <View style={[styles.logoBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Image source={{ uri: resolveImageUrl(tournament.logo_url) ?? undefined }} style={styles.logoImage} resizeMode="contain" accessibilityIgnoresInvertColors />
            </View>
          ) : null}
          {statusLabel ? (
            <View style={[styles.statusPill, { backgroundColor: colors.bg }]}>
              {tournament?.status === 'in_progress' ? (
                <LiveDot color={colors.primary} size={7} />
              ) : null}
              <Text style={[styles.statusPillText, { color: colors.text }]}>{statusLabel}</Text>
            </View>
          ) : null}
        </View>

        {/* Title and facts */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: accent }]}>{subtitle}</Text> : null}

          {facts.length > 0 ? (
            <View style={styles.factGrid}>
              {facts.map((f) => (
                <FactTile key={f.label} icon={f.icon} label={f.label} value={f.value} />
              ))}
            </View>
          ) : null}

          {feeText || rulesText ? (
            <View style={[styles.rulesBox, { backgroundColor: colors.primaryMuted, borderColor: colors.border }]}>
              <Info size={16} color={accent} />
              <View style={styles.rulesTexts}>
                {feeText ? <Text style={[styles.rulesTitle, { color: colors.text }]}>{feeText}</Text> : null}
                {rulesText ? <Text style={[styles.rulesBody, { color: colors.textMuted }]}>{rulesText}</Text> : null}
              </View>
            </View>
          ) : null}
        </View>

        {/* Managers: ask to join while the tournament still has free places */}
        {params.id ? <JoinRequestCard tournamentId={params.id} /> : null}
        {params.id ? <SponsorsStrip tournamentId={params.id} /> : null}

        {bracketRounds.length > 0 ? (
          <View style={styles.tabSection}>
            <TouchableOpacity
              style={[styles.bracketLink, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push(`/(public)/tournaments/${params.id}/bracket` as never)}
              activeOpacity={0.88}
              accessibilityRole="button"
            >
              <Text style={[styles.bracketLinkText, { color: colors.text }]}>{tr(tr('عرض الشجرة الإقصائية'))}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {tabsSection}

        {/* ─── المباريات: upcoming fixtures ─── */}
        {activeTab === 'matches' && (
          <View style={styles.tabSection}>
            <SectionTitleBanner
              title={tr('المباريات القادمة')}
              Icon={Calendar}
              onSeeAll={() => router.push(`/(public)/tournaments/${params.id}/matches` as any)}
            />

            {isFixturesLoading ? (
              <ActivityIndicator color={accent} style={styles.loader} />
            ) : upcomingMatches.length > 0 ? (
              upcomingMatches.map((m) => {
                const dt = m.scheduled_at ? new Date(m.scheduled_at) : null;
                const matchId = m.match?.id || m.id;
                const roundLabel = m.round_name || m.group_name;

                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => router.push(`/(public)/tournaments/${params.id}/match/${matchId}` as any)}
                    activeOpacity={0.88}
                  >
                    {roundLabel ? (
                      <View style={[styles.pill, { backgroundColor: colors.primaryMuted }]}>
                        <Text style={[styles.pillText, { color: colors.text }]}>{roundLabel}</Text>
                      </View>
                    ) : null}

                    <View style={styles.matchRow}>
                      <View style={styles.teamSide}>
                        <TeamLogo logoUrl={m.home_team?.logo_url} />
                        <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                          {m.home_team?.name || tr('لم يحدد بعد')}
                        </Text>
                      </View>

                      <View style={styles.timeBox}>
                        {dt ? (
                          <>
                            <Text style={[styles.dateText, { color: colors.textMuted }]}>{formatDayLong(m.scheduled_at!)}</Text>
                            <View style={styles.timeRow}>
                              <Clock size={12} color={accent} />
                              <Text style={[styles.timeText, { color: colors.text }]}>{formatTime(m.scheduled_at!)}</Text>
                            </View>
                          </>
                        ) : (
                          <Text style={[styles.dateText, { color: colors.textMuted }]}>{tr(tr('موعد غير محدد'))}</Text>
                        )}
                      </View>

                      <View style={[styles.teamSide, styles.teamSideEnd]}>
                        <Text style={[styles.teamName, styles.teamNameEnd, { color: colors.text }]} numberOfLines={1}>
                          {m.away_team?.name || tr('لم يحدد بعد')}
                        </Text>
                        <TeamLogo logoUrl={m.away_team?.logo_url} />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyCard icon={Calendar} text={tr('لا توجد مباريات قادمة مبرمجة حالياً')} />
            )}

            <TouchableOpacity
              style={[styles.fullScheduleButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push(`/(public)/tournaments/${params.id}/matches` as any)}
              activeOpacity={0.88}
            >
              <ChevronLeft size={16} color={accent} />
              <Text style={[styles.fullScheduleText, { color: colors.text }]}>
                {tr('الجدول الكامل للمباريات والنتائج')}
              </Text>
              <Trophy size={16} color={accent} />
            </TouchableOpacity>
          </View>
        )}

        {/* ─── الترتيب: standings tables and latest results ─── */}
        {activeTab === 'standings' && (
          <View style={styles.tabSection}>
            {isStandingsLoading ? (
              <ActivityIndicator color={accent} style={styles.loader} />
            ) : standingsGroups.length > 0 ? (
              standingsGroups.map((group, gIdx) => (
                <View
                  key={group.group_id ?? gIdx}
                  style={[styles.tableCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  {group.name ? (
                    <View style={[styles.tableTitleRow, { borderBottomColor: colors.border }]}>
                      <Text style={[styles.tableTitle, { color: colors.text }]}>{group.name}</Text>
                    </View>
                  ) : null}

                  <View style={[styles.tableHeaderRow, { backgroundColor: colors.bgMuted }]}>
                    <Text style={[styles.colRank, styles.colHeader, { color: colors.textMuted }]}>#</Text>
                    <Text style={[styles.colTeam, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('الفريق'))}</Text>
                    <Text style={[styles.colStat, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('لعب'))}</Text>
                    <Text style={[styles.colStat, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('فاز'))}</Text>
                    <Text style={[styles.colStat, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('تعادل'))}</Text>
                    <Text style={[styles.colStat, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('خسر'))}</Text>
                    <Text style={[styles.colPoints, styles.colHeader, { color: colors.textMuted }]}>{tr(tr('نقاط'))}</Text>
                  </View>

                  {group.rows?.map((row, rIdx) => (
                    <TouchableOpacity
                      key={row.team_id ?? rIdx}
                      style={[styles.tableRow, { borderBottomColor: colors.border }]}
                      onPress={() => router.push(`/(public)/tournaments/${params.id}/team/${row.team_id}` as any)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.colRank, styles.rankText, { color: rIdx === 0 ? accent : colors.textMuted }]}>
                        {rIdx + 1}
                      </Text>
                      <View style={[styles.colTeam, styles.teamCell]}>
                        <TeamLogo logoUrl={row.team?.logo_url} size={24} />
                        <Text style={[styles.standingName, { color: colors.text }]} numberOfLines={1}>
                          {row.team?.name || tr('فريق {0}', [row.team_id])}
                        </Text>
                      </View>
                      <Text style={[styles.colStat, styles.dataText, { color: colors.textMuted }]}>{row.played}</Text>
                      <Text style={[styles.colStat, styles.dataText, { color: colors.textMuted }]}>{row.wins}</Text>
                      <Text style={[styles.colStat, styles.dataText, { color: colors.textMuted }]}>{row.draws}</Text>
                      <Text style={[styles.colStat, styles.dataText, { color: colors.textMuted }]}>{row.losses}</Text>
                      <View style={styles.colPoints}>
                        <View style={[styles.pointsBadge, { backgroundColor: rIdx === 0 ? colors.primary : colors.bgMuted }]}>
                          <Text
                            style={[
                              styles.pointsText,
                              { color: rIdx === 0 ? colors.textOnPrimary : colors.text },
                            ]}
                          >
                            {row.points}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ))
            ) : (
              <EmptyCard icon={Trophy} text={tr('لم يتم تحديد جدول الترتيب لهذه البطولة بعد')} />
            )}

            {finishedMatches.length > 0 ? (
              <View style={styles.recentSection}>
                <SectionTitleBanner title={tr('آخر المباريات')} Icon={Trophy} />

                {finishedMatches.slice(0, 3).map((m) => {
                  const { home, away } = scoreOf(m);
                  const matchId = m.match?.id || m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      onPress={() => router.push(`/(public)/tournaments/${params.id}/match/${matchId}` as any)}
                      activeOpacity={0.88}
                    >
                      <View style={styles.recentTop}>
                        {m.round_name ? (
                          <View style={[styles.pill, { backgroundColor: colors.bgMuted }]}>
                            <Text style={[styles.pillText, { color: colors.textMuted }]}>{m.round_name}</Text>
                          </View>
                        ) : (
                          <View />
                        )}
                        {m.scheduled_at ? (
                          <Text style={[styles.dateText, { color: colors.textSubtle }]}>
                            {formatDayShort(m.scheduled_at)}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.recentRow}>
                        <Text style={[styles.teamName, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                          {m.home_team?.name || tr('لم يحدد بعد')}
                        </Text>
                        <View style={[styles.scorePill, { backgroundColor: colors.bgMuted }]}>
                          <Text style={[styles.scoreText, { color: colors.text }]}>{formatScore(home, away)}</Text>
                        </View>
                        <Text style={[styles.teamName, styles.teamNameEnd, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                          {m.away_team?.name || tr('لم يحدد بعد')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => router.push(`/(public)/tournaments/${params.id}/matches` as any)}
                  activeOpacity={0.88}
                >
                  <ChevronLeft size={16} color={accent} />
                  <Text style={[styles.linkButtonText, { color: accent }]}>{tr(tr('عرض جميع المباريات'))}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        )}

        {/* ─── الفرق: registered teams ─── */}
        {activeTab === 'teams' && (
          <View style={styles.tabSection}>
            {isTeamsLoading ? (
              <ActivityIndicator color={accent} style={styles.loader} />
            ) : tournamentTeams.length > 0 ? (
              tournamentTeams.map((tt) => {
                const teamId = tt.team_id ?? tt.id;
                const details = [tt.group?.name, tt.team?.city].filter(Boolean).join(' - ');
                return (
                  <TouchableOpacity
                    key={tt.id}
                    style={[styles.card, styles.teamRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => router.push(`/(public)/tournaments/${params.id}/team/${teamId}` as any)}
                    activeOpacity={0.88}
                  >
                    <ChevronLeft size={18} color={colors.textSubtle} />
                    <View style={styles.teamRowInfo}>
                      <Text style={[styles.teamRowName, { color: colors.text }]} numberOfLines={1}>
                        {tt.team?.name || tr('فريق مسجل')}
                      </Text>
                      {details ? (
                        <Text style={[styles.dateText, { color: colors.textMuted }]} numberOfLines={1}>
                          {details}
                        </Text>
                      ) : null}
                    </View>
                    <TeamLogo logoUrl={tt.team?.logo_url} size={40} />
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyCard icon={Users} text={tr('لا توجد فرق مسجلة في البطولة بعد')} />
            )}

            {tournamentTeams.length > 0 ? (
              <View style={[styles.tipBox, { backgroundColor: colors.primaryMuted }]}>
                <Info size={16} color={accent} />
                <Text style={[styles.tipText, { color: colors.textMuted }]}>
                  {tr('اضغط على أي فريق لعرض تفاصيله ولاعبيه وإحصائياته')}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {/* ─── النتائج: finished matches ─── */}
        {activeTab === 'results' && (
          <View style={styles.tabSection}>
            {isFixturesLoading ? (
              <ActivityIndicator color={accent} style={styles.loader} />
            ) : finishedMatches.length > 0 ? (
              finishedMatches.map((m) => {
                const { home, away } = scoreOf(m);
                const matchId = m.match?.id || m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => router.push(`/(public)/tournaments/${params.id}/match/${matchId}` as any)}
                    activeOpacity={0.88}
                  >
                    <View style={styles.recentTop}>
                      <View style={[styles.pill, { backgroundColor: colors.bgMuted }]}>
                        <Text style={[styles.pillText, { color: colors.textMuted }]}>{tr(tr('انتهت'))}</Text>
                      </View>
                      <Text style={[styles.dateText, { color: colors.textSubtle }]} numberOfLines={1}>
                        {m.round_name || m.group_name || ''}
                        {m.scheduled_at ? `  ${formatDayShort(m.scheduled_at)}` : ''}
                      </Text>
                    </View>

                    <View style={styles.resultRow}>
                      <View style={styles.teamSide}>
                        <TeamLogo logoUrl={m.home_team?.logo_url} />
                        <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                          {m.home_team?.name || tr('لم يحدد بعد')}
                        </Text>
                      </View>

                      <View style={[styles.scorePill, styles.scoreLarge, { backgroundColor: colors.primaryMuted }]}>
                        <Text style={[styles.scoreText, styles.scoreLargeText, { color: colors.text }]}>
                          {formatScore(home, away)}
                        </Text>
                      </View>

                      <View style={[styles.teamSide, styles.teamSideEnd]}>
                        <Text style={[styles.teamName, styles.teamNameEnd, { color: colors.text }]} numberOfLines={1}>
                          {m.away_team?.name || tr('لم يحدد بعد')}
                        </Text>
                        <TeamLogo logoUrl={m.away_team?.logo_url} />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyCard icon={Trophy} text={tr('لم تكتمل أي مباراة في البطولة بعد')} />
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

type ThemeColors = ReturnType<typeof useTheme>['colors'];

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    scrollContent: { paddingBottom: 40 },
    loader: { marginTop: 20 },
    logoFallback: { alignItems: 'center', justifyContent: 'center' },

    hero: {
      marginHorizontal: 16,
      marginTop: 12,
      height: 180,
      borderRadius: 20,
      borderWidth: 1,
      overflow: 'hidden',
    },
    heroImage: { width: '100%', height: '100%' },
    statusPill: {
      position: 'absolute',
      top: 12,
      end: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    statusPillText: { fontSize: 11, fontFamily: fontFamily.extrabold },
  
    infoCard: {
      marginHorizontal: 16,
      marginTop: 14,
      borderRadius: 20,
      borderWidth: 1,
      padding: 16,
    },
    title: { fontSize: 19, fontFamily: fontFamily.black, textAlign: 'right' },
    subtitle: { fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right', marginTop: 2 },
    metaGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
    },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
    metaItemText: { fontSize: 12, fontFamily: fontFamily.semibold },
    rulesBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      marginTop: 12,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
    },
    rulesTexts: { flex: 1, gap: 4 },
    rulesTitle: { fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right' },
    rulesBody: { fontSize: 12, lineHeight: 18, fontFamily: fontFamily.regular, textAlign: 'right' },

    tabsScroll: { flexGrow: 0, marginTop: 16 },
    tabsRow: { paddingHorizontal: 16, gap: 4 },
    tabButton: { paddingHorizontal: 12, paddingTop: 8, gap: 8, alignItems: 'center' },
    tabButtonText: { fontSize: 13, fontFamily: fontFamily.bold },
    tabButtonTextActive: { fontFamily: fontFamily.extrabold },
    tabIndicator: { alignSelf: 'stretch', height: 3, borderRadius: 3 },
    logoBadge: {
      position: 'absolute',
      bottom: 12,
      start: 12,
      width: 64,
      height: 64,
      borderRadius: 16,
      borderWidth: 1,
      padding: 6,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoImage: { width: '100%', height: '100%' },
    factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },

    tabSection: { marginHorizontal: 16, marginTop: 18, gap: 10 },
    bracketLink: { borderRadius: 16, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
    bracketLinkText: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 2,
    },
    sectionTitle: { fontSize: 17, fontFamily: fontFamily.extrabold, textAlign: 'right' },
    linkButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 },
    linkButtonText: { fontSize: 13, fontFamily: fontFamily.bold },

    card: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 10 },
    pill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    pillText: { fontSize: 10, fontFamily: fontFamily.bold },
    dateText: { fontSize: 11, fontFamily: fontFamily.regular },

    matchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    teamSide: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
    teamSideEnd: { flexDirection: 'row-reverse' },
    teamName: { flex: 1, fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right' },
    teamNameEnd: { textAlign: 'left' },
    timeBox: { alignItems: 'center', paddingHorizontal: 6, gap: 2 },
    timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    timeText: { fontSize: 13, fontFamily: fontFamily.extrabold },

    fullScheduleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1,
    },
    fullScheduleText: { fontSize: 13, fontFamily: fontFamily.bold },

    emptyCard: {
      alignItems: 'center',
      gap: 10,
      padding: 24,
      borderRadius: 16,
      borderWidth: 1,
    },
    emptyText: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'center' },

    tableCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
    tableTitleRow: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
    tableTitle: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
    tableHeaderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8 },
    colHeader: { fontSize: 11, fontFamily: fontFamily.bold, textAlign: 'center' },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 8,
      borderBottomWidth: 1,
    },
    colRank: { width: 26, textAlign: 'center', fontSize: 12 },
    rankText: { fontFamily: fontFamily.black },
    colTeam: { flex: 1 },
    colStat: { width: 34, textAlign: 'center' },
    colPoints: { width: 44, alignItems: 'center' },
    teamCell: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingEnd: 6 },
    standingName: { flex: 1, fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right' },
    dataText: { fontSize: 12, fontFamily: fontFamily.semibold },
    pointsBadge: { minWidth: 30, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8, alignItems: 'center' },
    pointsText: { fontSize: 12, fontFamily: fontFamily.black },

    recentSection: { gap: 10, marginTop: 8 },
    recentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    recentRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    scorePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    scoreText: { fontSize: 13, fontFamily: fontFamily.black, textAlign: 'center' },
    scoreLarge: { paddingHorizontal: 12, paddingVertical: 6 },
    scoreLargeText: { fontSize: 16 },
    resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },

    teamRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    teamRowInfo: { flex: 1, gap: 2 },
    teamRowName: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },

    tipBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: 14,
    },
    tipText: { flex: 1, fontSize: 12, lineHeight: 18, fontFamily: fontFamily.regular, textAlign: 'right' },
  });
}
