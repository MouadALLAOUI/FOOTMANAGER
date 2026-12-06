import { LiveDot } from '@/components/ui/LiveDot';
import { CairoText as Text } from '@/components/ui/CairoText';
import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { fontFamily } from '@/theme/fonts';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Calendar, Clock, Goal, MapPin, Share2, Shield, Trophy, User, Users, type LucideIcon } from '@/components/icons';

import { useToast } from '@/components/ui/Toast';
import {
  useTournamentDetail,
  useTournamentMatchDetail,
  useTournamentStandings,
  type MatchEventItem,
} from '@/api/publicTournaments';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type MatchSubTab = 'details' | 'stats' | 'standings' | 'lineup';

const SUB_TABS: { key: MatchSubTab; label: string }[] = [
  { key: 'details', label: 'التفاصيل' },
  { key: 'stats', label: 'الإحصائيات' },
  { key: 'standings', label: 'الترتيب' },
  { key: 'lineup', label: 'التشكيلة' },
];

export default function TournamentMatchDetailScreen(): React.JSX.Element {
  const router = useRouter();
  const { id: tournamentId, matchId } = useLocalSearchParams<{ id: string; matchId: string }>();
  const toast = useToast();
  const { colors } = useTheme();

  const [activeTab, setActiveTab] = useState<MatchSubTab>('details');

  const { data: tournamentResponse } = useTournamentDetail(tournamentId);
  const tournament = tournamentResponse?.data;

  const { data: matchResponse, isLoading } = useTournamentMatchDetail(tournamentId, matchId);
  const match = matchResponse?.data;

  const { data: standingsResponse, isLoading: isStandingsLoading } = useTournamentStandings(tournamentId);
  const groups = standingsResponse?.data?.groups ?? [];

  const homeName = match?.home_team?.name || tr('الفريق الأول');
  const awayName = match?.away_team?.name || tr('الفريق الثاني');

  const handleShare = () => {
    const scoreStr =
      match?.home_score != null && match?.away_score != null
        ? `${homeName} ${match.home_score} - ${match.away_score} ${awayName}`
        : tr('{0} ضد {1}', [homeName, awayName]);
    const text = tr('نتيجة مباراة {0}:\n⚽ {1}\nتابع التفاصيل الكاملة على أجي نقصرو!', [tournament?.name || 'البطولة', scoreStr]);
    Linking.openURL(`whatsapp://send?text=${encodeURIComponent(text)}`).catch(() => {
      toast.show(tr('تعذر فتح تطبيق واتساب للمشاركة'), 'error');
    });
  };

  const stadiumName = match?.stadium?.name || tournament?.stadium?.name || null;
  const roundName = match?.round?.name || match?.group?.name || null;

  const scheduledDt = match?.scheduled_at ? new Date(match.scheduled_at) : null;
  const dateStr = scheduledDt
    ? scheduledDt.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
    : tr('التاريخ غير محدد');
  const timeStr = scheduledDt ? scheduledDt.toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' }) : '—';

  const isFinished = !!(match?.is_finished || match?.status === 'finished' || match?.status === 'completed');
  const isLive = !!(match?.is_live || match?.status === 'live');
  const hasScore = match?.home_score != null && match?.away_score != null;
  const homeWon = isFinished && hasScore && (match?.home_score ?? 0) > (match?.away_score ?? 0);
  const awayWon = isFinished && hasScore && (match?.away_score ?? 0) > (match?.home_score ?? 0);

  if (!isLoading && !match) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل المباراة'))}</Text>
      </View>
    );
  }

  const openTeam = (teamId?: number | null) => {
    if (teamId != null) router.push(`/(public)/tournaments/${tournamentId}/team/${teamId}` as never);
  };

  const events: MatchEventItem[] = match?.events ?? [];

  // Real counts from the match events only; nothing estimated.
  const countFor = (teamName: string | null | undefined, type: string) =>
    events.filter((e) => e.type === type && (teamName ? e.team_name === teamName : true)).length;

  // The group the two teams play in, from the standings the API returns.
  const matchGroup =
    groups.find((g) => g.rows?.some((r) => r.team_id === match?.home_team?.id)) ??
    groups.find((g) => g.rows?.some((r) => r.team_id === match?.away_team?.id)) ??
    null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <>
            {/* Scoreboard: charcoal, lime for the winner and for live */}
            <View style={[styles.board, { backgroundColor: colors.charcoal }]}>
              {roundName ? (
                <View style={[styles.roundPill, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.roundPillText, { color: colors.charcoal }]}>{roundName}</Text>
                </View>
              ) : null}

              <View style={styles.boardRow}>
                <BoardTeam
                  name={homeName}
                  logoUrl={match?.home_team?.logo_url}
                  onPress={() => openTeam(match?.home_team?.id)}
                  enabled={match?.home_team?.id != null}
                />

                <View style={styles.boardCenter}>
                  {isFinished || isLive ? (
                    <View style={styles.scoreRow}>
                      <Text style={[styles.score, { color: homeWon ? colors.primary : colors.textOnDark }]}>{match?.home_score ?? 0}</Text>
                      <Text style={[styles.scoreSep, { color: colors.textOnDark }]}>-</Text>
                      <Text style={[styles.score, { color: awayWon ? colors.primary : colors.textOnDark }]}>{match?.away_score ?? 0}</Text>
                    </View>
                  ) : (
                    <Text style={[styles.time, { color: colors.textOnDark }]}>{timeStr}</Text>
                  )}
                  <View style={[styles.statusPill, { backgroundColor: isLive ? colors.danger : 'rgba(255,255,255,0.14)' }]}>
                    {isLive ? <LiveDot color="#FFFFFF" size={6} /> : null}
                    <Text style={[styles.statusText, { color: colors.textOnDark }]}>
                      {isLive ? tr('مباشر') : isFinished ? tr('انتهت') : tr('قادمة')}
                    </Text>
                  </View>
                </View>

                <BoardTeam
                  name={awayName}
                  logoUrl={match?.away_team?.logo_url}
                  onPress={() => openTeam(match?.away_team?.id)}
                  enabled={match?.away_team?.id != null}
                />
              </View>
            </View>

            {/* Facts: stadium, date and time, tournament */}
            <View style={styles.facts}>
              <Fact icon={MapPin} label={tr('الملعب')} value={stadiumName ?? tr('غير محدد')} />
              <Fact icon={Calendar} label={tr('التاريخ')} value={dateStr} />
              <Fact icon={Trophy} label={tr('البطولة')} value={tournament?.name ?? '—'} />
            </View>

            {/* Sections */}
            <View style={[styles.segment, { backgroundColor: colors.bgMuted }]}>
              {SUB_TABS.map((t) => {
                const selected = activeTab === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setActiveTab(t.key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    style={[styles.segmentBtn, selected && { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.segmentText, { color: selected ? colors.charcoal : colors.textMuted }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {activeTab === 'details' && (
              <Panel title={tr('أحداث المباراة')} icon={Clock}>
                {events.length > 0 ? (
                  events.map((ev, i) => (
                    <View key={ev.id ?? i} style={[styles.eventRow, { borderTopColor: colors.border }, i === 0 && styles.eventFirst]}>
                      <View style={[styles.minute, { backgroundColor: colors.primaryMuted }]}>
                        <Text style={[styles.minuteText, { color: colors.text }]}>{ev.minute ? `${ev.minute}'` : '-'}</Text>
                      </View>
                      <EventIcon type={ev.type} />
                      <View style={styles.eventText}>
                        <Text style={[styles.eventTitle, { color: colors.text }]}>
                          {eventLabel(ev)}
                          {ev.player_name ? ` - ${ev.player_name}` : ''}
                        </Text>
                        {ev.team_name || ev.assist_player_name ? (
                          <Text style={[styles.eventSub, { color: colors.textMuted }]}>
                            {ev.team_name ?? ''}
                            {ev.assist_player_name ? tr(' (تمريرة: {0})', [ev.assist_player_name]) : ''}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.muted, { color: colors.textMuted }]}>
                    {isFinished ? tr('لا توجد أحداث مسجلة') : tr('المباراة لم تبدأ بعد، ستظهر الأحداث مباشرة عند انطلاقها')}
                  </Text>
                )}
                <View style={[styles.refereeRow, { borderTopColor: colors.border }]}>
                  <Fact icon={User} label={tr('الحكم')} value={match?.referee_name || tr('غير محدد')} compact />
                </View>
              </Panel>
            )}

            {activeTab === 'stats' && (
              <Panel title={tr('إحصائيات المباراة')} icon={Trophy}>
                {events.length === 0 && !hasScore ? (
                  <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('لا توجد إحصائيات بعد'))}</Text>
                ) : (
                  <>
                    <StatLine label={tr('الأهداف')} home={match?.home_score ?? 0} away={match?.away_score ?? 0} />
                    <StatLine
                      label={tr('البطاقات الصفراء')}
                      home={countFor(match?.home_team?.name, 'yellow_card')}
                      away={countFor(match?.away_team?.name, 'yellow_card')}
                    />
                    <StatLine
                      label={tr('البطاقات الحمراء')}
                      home={countFor(match?.home_team?.name, 'red_card')}
                      away={countFor(match?.away_team?.name, 'red_card')}
                    />
                  </>
                )}
              </Panel>
            )}

            {activeTab === 'standings' && (
              <Panel title={matchGroup?.name ? tr('ترتيب {0}', [matchGroup.name]) : tr('ترتيب المجموعة')} icon={Trophy}>
                {isStandingsLoading ? (
                  <ActivityIndicator color={colors.primary} />
                ) : matchGroup ? (
                  matchGroup.rows.map((row, i) => {
                    const mine = row.team_id === match?.home_team?.id || row.team_id === match?.away_team?.id;
                    return (
                      <Pressable
                        key={row.team_id}
                        onPress={() => openTeam(row.team_id)}
                        accessibilityRole="button"
                        style={[styles.tableRow, { borderTopColor: colors.border }, mine && { backgroundColor: colors.primaryMuted }]}
                      >
                        <Text style={[styles.rank, { color: colors.textMuted }]}>{i + 1}</Text>
                        <Text style={[styles.tableName, { color: colors.text }]} numberOfLines={1}>
                          {row.team?.name ?? tr('فريق {0}', [row.team_id])}
                        </Text>
                        <Text style={[styles.tableNum, { color: colors.textMuted }]}>{row.played}</Text>
                        <View style={[styles.pointsBox, { backgroundColor: i === 0 ? colors.primary : colors.bgMuted }]}>
                          <Text style={[styles.pointsText, { color: i === 0 ? colors.charcoal : colors.text }]}>{row.points}</Text>
                        </View>
                      </Pressable>
                    );
                  })
                ) : (
                  <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('لم يتم تحديد جدول الترتيب بعد'))}</Text>
                )}
                <Pressable
                  onPress={() => router.push(`/(public)/tournaments/${tournamentId}` as never)}
                  accessibilityRole="button"
                  style={[styles.fullTableBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.fullTableText, { color: colors.text }]}>{tr(tr('جدول الترتيب الكامل'))}</Text>
                </Pressable>
              </Panel>
            )}

            {activeTab === 'lineup' && (
              <Panel title={tr('التشكيلة الأساسية')} icon={Users}>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  {tr('يتم اعتماد التشكيلة الرسمية من طرف مدربي الفريقين قبل صافرة البداية')}
                </Text>
              </Panel>
            )}

            <Pressable
              onPress={handleShare}
              accessibilityRole="button"
              style={[styles.shareBtn, { backgroundColor: colors.primary }]}
            >
              <Share2 size={18} color={colors.charcoal} />
              <Text style={[styles.shareText, { color: colors.charcoal }]}>{tr(tr('مشاركة النتيجة'))}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function eventLabel(ev: MatchEventItem): string {
  if (ev.type === 'goal') return tr('هدف');
  if (ev.type === 'yellow_card') return tr('بطاقة صفراء');
  if (ev.type === 'red_card') return tr('بطاقة حمراء');
  return ev.description || tr('حدث');
}

function EventIcon({ type }: { type: string }): React.JSX.Element {
  const { colors } = useTheme();
  if (type === 'goal') return <Goal size={18} color={colors.text} />;
  if (type === 'yellow_card') return <View style={styles.yellow} />;
  if (type === 'red_card') return <View style={styles.red} />;
  return <Shield size={16} color={colors.textMuted} />;
}

// A team on the scoreboard: the logo is the way into the team's own page.
function BoardTeam({
  name,
  logoUrl,
  onPress,
  enabled,
}: {
  name: string;
  logoUrl?: string | null;
  onPress: () => void;
  enabled: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={tr('فتح صفحة {0}', [name])}
      activeOpacity={0.85}
      style={styles.boardTeam}
    >
      <View style={[styles.disc, { backgroundColor: colors.surface }]}>
        <TeamLogo logoUrl={logoUrl} size={54} />
      </View>
      <Text style={[styles.boardTeamName, { color: colors.textOnDark }]} numberOfLines={2}>
        {name}
      </Text>
    </TouchableOpacity>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  compact,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  compact?: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[compact ? styles.factCompact : styles.fact, !compact && { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.factIcon, { backgroundColor: colors.primary }]}>
        <Icon size={14} color={colors.charcoal} />
      </View>
      <Text style={[styles.factLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.factValue, { color: colors.text }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.panelHead, { borderBottomColor: colors.border }]}>
        <Icon size={16} color={colors.text} />
        <Text style={[styles.panelTitle, { color: colors.text }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function StatLine({ label, home, away }: { label: string; home: number; away: number }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.statLine, { borderTopColor: colors.border }]}>
      <Text style={[styles.statNum, { color: colors.text }]}>{home}</Text>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.statNum, { color: colors.text }]}>{away}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  loader: { marginTop: 60 },
  muted: { fontSize: 13, fontFamily: fontFamily.regular, textAlign: 'center', lineHeight: 20 },

  board: { borderRadius: 22, padding: 16, paddingTop: 14, gap: 14 },
  roundPill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  roundPillText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  boardRow: { flexDirection: 'row', alignItems: 'center' },
  boardTeam: { flex: 1, alignItems: 'center', gap: 8 },
  disc: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  boardTeamName: { fontSize: 13, fontFamily: fontFamily.black, textAlign: 'center' },
  boardCenter: { alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  score: { fontSize: 34, fontFamily: fontFamily.black },
  scoreSep: { fontSize: 22, fontFamily: fontFamily.bold },
  time: { fontSize: 22, fontFamily: fontFamily.black },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontFamily: fontFamily.extrabold },

  facts: { gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 1, padding: 10, flexWrap: 'wrap' },
  factCompact: { flex: 1, gap: 6, alignItems: 'flex-end' },
  factIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  factLabel: { fontSize: 11, fontFamily: fontFamily.semibold },
  factValue: { flex: 1, fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right' },

  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 2 },
  segmentBtn: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 12, fontFamily: fontFamily.bold },

  panel: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 10, borderBottomWidth: 1 },
  panelTitle: { fontSize: 15, fontFamily: fontFamily.extrabold },

  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  eventFirst: { borderTopWidth: 0 },
  minute: { minWidth: 44, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  minuteText: { fontSize: 12, fontFamily: fontFamily.black },
  eventText: { flex: 1, gap: 2, alignItems: 'flex-start' },
  eventTitle: { fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right', alignSelf: 'stretch' },
  eventSub: { fontSize: 11, fontFamily: fontFamily.regular, textAlign: 'right', alignSelf: 'stretch' },
  yellow: { width: 13, height: 17, borderRadius: 3, backgroundColor: '#EAB308' },
  red: { width: 13, height: 17, borderRadius: 3, backgroundColor: '#EF4444' },
  refereeRow: { borderTopWidth: 1, paddingTop: 12, flexDirection: 'row' },

  statLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1 },
  statNum: { fontSize: 18, fontFamily: fontFamily.black, minWidth: 36, textAlign: 'center' },
  statLabel: { fontSize: 12, fontFamily: fontFamily.bold, flex: 1, textAlign: 'center' },

  tableRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 6, borderTopWidth: 1, borderRadius: 8 },
  rank: { width: 20, textAlign: 'center', fontSize: 12, fontFamily: fontFamily.black },
  tableName: { flex: 1, fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'right' },
  tableNum: { fontSize: 12, fontFamily: fontFamily.semibold, minWidth: 22, textAlign: 'center' },
  pointsBox: { minWidth: 34, borderRadius: 8, alignItems: 'center', paddingVertical: 3 },
  pointsText: { fontSize: 12, fontFamily: fontFamily.black },
  fullTableBtn: { borderWidth: 1, borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  fullTableText: { fontSize: 13, fontFamily: fontFamily.bold },

  shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 999, marginTop: 4 },
  shareText: { fontSize: 14, fontFamily: fontFamily.extrabold },
});
