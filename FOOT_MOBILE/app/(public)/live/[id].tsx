import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { TeamLogo } from '@/components/tournament/TeamLogo';
import { useLiveMatch, type LiveEvent, type LiveMatch, type LiveStatistics } from '@/api/liveMatches';
import { eventLabel, minuteLabel, periodLabel } from '@/components/live/liveLabels';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

// Stat rows shown only when both teams report a value for them.
const STAT_ROWS: { key: keyof LiveStatistics; label: string; suffix?: string }[] = [
  { key: 'possession', label: 'الاستحواذ', suffix: '%' },
  { key: 'shots', label: 'التسديدات' },
  { key: 'shots_on_target', label: 'تسديدات على المرمى' },
  { key: 'corners', label: 'الركنيات' },
  { key: 'fouls', label: 'الأخطاء' },
  { key: 'yellow_cards', label: 'البطاقات الصفراء' },
  { key: 'red_cards', label: 'البطاقات الحمراء' },
];

export default function LiveMatchScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, isLoading, isError, isFetching, refetch } = useLiveMatch(id);
  const match: LiveMatch | undefined = data?.data;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
            {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError || !match ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل المباراة'))}</Text>
          <Text style={[styles.retry, { color: colors.text }]} onPress={() => void refetch()} accessibilityRole="button">
            {tr('إعادة المحاولة')}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} />}
        >
          {/* Scoreboard */}
          <View style={[styles.board, { backgroundColor: colors.charcoal }]}>
            <View style={[styles.statusBadge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.statusText, { color: colors.textOnPrimary }]}>
                {periodLabel(match.status)}
                {minuteLabel(match) ? ` · ${minuteLabel(match)}` : ''}
              </Text>
            </View>
            <View style={styles.scoreRow}>
              <BoardSide name={match.home_team.name} logoUrl={match.home_team.logo_url} />
              <Text style={[styles.score, { color: colors.textOnDark }]}>
                {match.score.home ?? 0} - {match.score.away ?? 0}
              </Text>
              <BoardSide name={match.away_team.name} logoUrl={match.away_team.logo_url} />
            </View>
            {match.stadium?.name ? <Text style={[styles.venue, { color: colors.textOnDark }]}>{match.stadium.name}</Text> : null}
          </View>

          {/* Events */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('الأحداث'))}</Text>
            {match.events && match.events.length > 0 ? (
              match.events.map((event) => <EventRow key={event.id} event={event} />)
            ) : (
              <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('لا توجد أحداث بعد'))}</Text>
            )}
          </View>

          {/* Statistics */}
          <StatsSection match={match} />
        </ScrollView>
      )}
    </View>
  );
}

function BoardSide({ name, logoUrl }: { name: string | null; logoUrl?: string | null }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={styles.side}>
      <TeamLogo logoUrl={logoUrl} size={44} />
      <Text style={[styles.teamName, { color: colors.textOnDark }]} numberOfLines={1}>
        {name ?? '—'}
      </Text>
    </View>
  );
}

function EventRow({ event }: { event: LiveEvent }): React.JSX.Element {
  const { colors } = useTheme();
  const minute = event.minute != null ? `${event.minute}${event.added_time ? `+${event.added_time}` : ''}'` : '';
  const who = event.player?.name ?? null;
  const meta = [who, event.team_name].filter(Boolean).join(' · ');
  return (
    <View style={[styles.eventRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.eventMinute, { color: colors.textMuted }]}>{minute}</Text>
      <View style={styles.eventBody}>
        <Text style={[styles.eventTitle, { color: colors.text }]}>{eventLabel(event.type)}</Text>
        {meta ? <Text style={[styles.eventMeta, { color: colors.textMuted }]}>{meta}</Text> : null}
      </View>
    </View>
  );
}

function StatsSection({ match }: { match: LiveMatch }): React.JSX.Element | null {
  const { colors } = useTheme();
  // Match rows by team id, never by position in the array.
  const home = (match.statistics ?? []).find((s) => s.team_id === match.home_team.id);
  const away = (match.statistics ?? []).find((s) => s.team_id === match.away_team.id);
  if (!home || !away) return null;

  const rows = STAT_ROWS.filter((row) => home[row.key] != null && away[row.key] != null);
  if (rows.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('الإحصائيات'))}</Text>
      {rows.map((row) => {
        const h = Number(home[row.key]);
        const a = Number(away[row.key]);
        const total = h + a;
        const homeShare = total > 0 ? (h / total) * 100 : 50;
        return (
          <View key={row.key} style={styles.statBlock}>
            <View style={styles.statLine}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {h}
                {row.suffix ?? ''}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{row.label}</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {a}
                {row.suffix ?? ''}
              </Text>
            </View>
            <View style={[styles.statBar, { backgroundColor: colors.bgMuted }]}>
              <View style={[styles.statBarHome, { width: `${homeShare}%`, backgroundColor: colors.primary }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 20, paddingTop: 8 },

  board: { borderRadius: 12, padding: 18, gap: 12, alignItems: 'center' },
  statusBadge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  statusText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', gap: 10 },
  side: { flex: 1, alignItems: 'center', gap: 8 },
  teamName: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'center' },
  score: { fontSize: 36, fontFamily: fontFamily.black, minWidth: 96, textAlign: 'center' },
  venue: { fontSize: 12, fontFamily: fontFamily.regular, opacity: 0.85 },

  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  eventMinute: { width: 44, fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'center' },
  eventBody: { flex: 1, gap: 2 },
  eventTitle: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  eventMeta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },

  statBlock: { gap: 6 },
  statLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statLabel: { fontSize: 13, fontFamily: fontFamily.regular },
  statValue: { fontSize: 14, fontFamily: fontFamily.extrabold, minWidth: 40, textAlign: 'center' },
  statBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  statBarHome: { height: 6 },
});
