import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { List as ListIcon, Network, Trophy } from '@/components/icons';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import {
  useTournamentBracket,
  useTournamentDetail,
  type BracketFixture,
  type BracketRound,
} from '@/api/publicTournaments';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

// Knockout bracket, read-only. Teams that are not decided yet are labelled, never invented.
export default function TournamentBracketScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch } = useTournamentBracket(id);
  const { data: detailResponse } = useTournamentDetail(id);
  const rounds: BracketRound[] = Array.isArray(data?.data) ? data.data : [];
  const tournamentName = detailResponse?.data?.name ?? null;
  const [view, setView] = useState<'compact' | 'full'>('compact');

  // The current phase is the first round that still has a match to decide.
  const current = rounds.find((r) => r.fixtures.some((f) => !isDecided(f)));
  const phase = rounds.length === 0 ? null : current ? stageLabel(current) : tr('انتهت البطولة');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل الشجرة الإقصائية'))}</Text>
          <Text style={[styles.retry, { color: colors.text }]} onPress={() => void refetch()} accessibilityRole="button">
            {tr('إعادة المحاولة')}
          </Text>
        </View>
      ) : rounds.length === 0 ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('لم تُحدَّد الشجرة الإقصائية بعد'))}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header: tournament, knockout stage, current phase, trophy accent */}
          <View style={[styles.header, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.trophy, { backgroundColor: colors.primary }]}>
              <Trophy size={22} color={colors.charcoal} />
            </View>
            <View style={styles.headerText}>
              {tournamentName ? (
                <Text style={[styles.tournamentName, { color: colors.text }]} numberOfLines={2}>
                  {tournamentName}
                </Text>
              ) : null}
              <Text style={[styles.stageName, { color: colors.textMuted }]}>{tr(tr('الإقصائيات'))}</Text>
              {phase ? (
                <View style={[styles.phasePill, { backgroundColor: colors.primaryMuted }]}>
                  <Text style={[styles.phaseText, { color: colors.text }]}>{tr('المرحلة الحالية: {0}', [phase])}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* View switch: compact for reading on the phone, full for the whole progression */}
          <View style={[styles.switch, { backgroundColor: colors.bgMuted }]}>
            <ViewButton label={tr('قائمة')} icon={ListIcon} active={view === 'compact'} onPress={() => setView('compact')} />
            <ViewButton label={tr('الشجرة كاملة')} icon={Network} active={view === 'full'} onPress={() => setView('full')} />
          </View>

          {view === 'compact' ? (
            rounds.map((round) => (
              <View key={round.round_id} style={styles.round}>
                <RoundTitle round={round} />
                {round.fixtures.map((fixture) => (
                  <MatchCard key={fixture.id} fixture={fixture} stage={round.stage} />
                ))}
              </View>
            ))
          ) : (
            <FullBracket rounds={rounds} />
          )}
        </ScrollView>
      )}
    </View>
  );
}

// Stage names come from the backend's round stage; an unknown stage keeps the round's own name.
const STAGE_LABELS: Record<string, string> = {
  play_in: 'الدور التمهيدي',
  round_of_16: 'دور الـ16',
  quarterfinal: 'ربع النهائي',
  semifinal: 'نصف النهائي',
  third_place: 'المركز الثالث',
  final: 'النهائي',
};

function stageLabel(round: BracketRound): string {
  return STAGE_LABELS[round.stage] ?? round.name;
}

// The API reports 0-0 on fixtures that have not been played: show a score only once play has started.
const NOT_STARTED = ['scheduled', 'warmup', 'cancelled', 'postponed'];

// A fixture is decided once it has a winner, or it is a bye (one team goes through without a match).
function isDecided(f: BracketFixture): boolean {
  if (f.winner_team_id != null) return true;
  return !!f.bye_team && !f.home_team && !f.away_team;
}

function RoundTitle({ round }: { round: BracketRound }): React.JSX.Element {
  const { colors } = useTheme();
  const isFinal = round.stage === 'final';
  return (
    <View style={styles.roundTitleRow}>
      {isFinal ? <Trophy size={18} color={colors.text} /> : null}
      <Text style={[styles.roundTitle, { color: colors.text }]}>{stageLabel(round)}</Text>
    </View>
  );
}

function ViewButton({
  label,
  icon: Icon,
  active,
  onPress,
}: {
  label: string;
  icon: typeof ListIcon;
  active: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.switchBtn, active && { backgroundColor: colors.primary }]}
    >
      <Icon size={16} color={active ? colors.charcoal : colors.textMuted} />
      <Text style={[styles.switchText, { color: active ? colors.charcoal : colors.textMuted }]}>{label}</Text>
    </Pressable>
  );
}

const CARD_H = 124;
const COL_W = 210;
const FINAL_COL_W = 250;

// The whole progression: one column per round, connector stubs from each match to the next round.
function FullBracket({ rounds }: { rounds: BracketRound[] }): React.JSX.Element {
  const { colors } = useTheme();
  const bodyHeight = Math.max(1, rounds[0]?.fixtures.length ?? 1) * (CARD_H + 16);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fullContent}>
      {rounds.map((round, index) => {
        const isFinal = round.stage === 'final';
        const isLast = index === rounds.length - 1;
        return (
          <View key={round.round_id} style={[styles.fullColumn, { width: isFinal ? FINAL_COL_W : COL_W }]}>
            <RoundTitle round={round} />
            <View style={[styles.fullBody, { height: bodyHeight }]}>
              {round.fixtures.map((fixture) => (
                <View key={fixture.id} style={styles.fullCell}>
                  <MatchCard fixture={fixture} stage={round.stage} fixedHeight={CARD_H} />
                  {!isLast ? <View style={[styles.stub, { backgroundColor: colors.border }]} /> : null}
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

function MatchCard({
  fixture,
  stage,
  fixedHeight,
}: {
  fixture: BracketFixture;
  stage: string;
  fixedHeight?: number;
}): React.JSX.Element {
  const { colors } = useTheme();
  const isFinal = stage === 'final';
  const started = fixture.status != null && !NOT_STARTED.includes(fixture.status);
  const hasScore = started && fixture.home_score != null && fixture.away_score != null;
  const when = fixture.scheduled_at
    ? new Date(fixture.scheduled_at).toLocaleString('ar-MA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;
  const cardStyle = [
    styles.card,
    isFinal && styles.cardFinal,
    { backgroundColor: colors.surface, borderColor: isFinal ? colors.primary : colors.border },
    fixedHeight ? { height: fixedHeight } : null,
  ];

  // A bye advances one team without a match: show it as such, not as a missing opponent.
  if (fixture.bye_team && !fixture.home_team && !fixture.away_team) {
    return (
      <View style={cardStyle}>
        <TeamRow name={fixture.bye_team.name} logoUrl={fixture.bye_team.logo_url} big={isFinal} />
        <Text style={[styles.meta, { color: colors.textMuted }]}>{tr(tr('تأهل مباشر'))}</Text>
      </View>
    );
  }

  return (
    <View style={cardStyle}>
      <TeamRow
        name={fixture.home_team?.name ?? tr('بانتظار الفريق')}
        logoUrl={fixture.home_team?.logo_url}
        score={hasScore ? fixture.home_score : null}
        winner={fixture.winner_team_id != null && fixture.winner_team_id === fixture.home_team?.id}
        muted={!fixture.home_team}
        big={isFinal}
      />
      <TeamRow
        name={fixture.away_team?.name ?? tr('بانتظار الفريق')}
        logoUrl={fixture.away_team?.logo_url}
        score={hasScore ? fixture.away_score : null}
        winner={fixture.winner_team_id != null && fixture.winner_team_id === fixture.away_team?.id}
        muted={!fixture.away_team}
        big={isFinal}
      />
      {when ? <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>{when}</Text> : null}
    </View>
  );
}

// The winner's row is lime, so the qualified team reads first without losing the name.
function TeamRow({
  name,
  logoUrl,
  score,
  winner,
  muted,
  big,
}: {
  name: string;
  logoUrl?: string | null;
  score?: number | null;
  winner?: boolean;
  muted?: boolean;
  big?: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  const ink = winner ? colors.charcoal : muted ? colors.textMuted : colors.text;
  return (
    <View style={[styles.teamRow, winner && { backgroundColor: colors.primary }]}>
      <TeamLogo logoUrl={logoUrl} size={big ? 40 : 28} />
      <Text style={[styles.teamName, big && styles.teamNameBig, { color: ink }, winner && styles.bold]} numberOfLines={1}>
        {name}
      </Text>
      {score != null ? (
        <Text style={[styles.score, big && styles.scoreBig, { color: ink }]}>{score}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 16, paddingTop: 12 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, borderWidth: 1, padding: 14 },
  trophy: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 4, alignItems: 'flex-start' },
  tournamentName: { fontSize: 17, fontFamily: fontFamily.black, textAlign: 'right', alignSelf: 'stretch' },
  stageName: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'right', alignSelf: 'stretch' },
  phasePill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  phaseText: { fontSize: 12, fontFamily: fontFamily.bold },

  switch: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  switchBtn: { flex: 1, minHeight: 40, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  switchText: { fontSize: 13, fontFamily: fontFamily.bold },

  round: { gap: 10 },
  roundTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roundTitle: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },

  card: { borderRadius: 16, borderWidth: 1, padding: 10, gap: 6, justifyContent: 'center' },
  cardFinal: { padding: 16, gap: 10, borderWidth: 2 },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10 },
  teamName: { flex: 1, fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  teamNameBig: { fontSize: 16, fontFamily: fontFamily.black },
  bold: { fontFamily: fontFamily.black },
  score: { fontSize: 15, fontFamily: fontFamily.black, minWidth: 20, textAlign: 'center' },
  scoreBig: { fontSize: 22 },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },

  fullContent: { paddingVertical: 8, paddingHorizontal: 4, gap: 28 },
  fullColumn: { gap: 10 },
  fullBody: { justifyContent: 'space-around' },
  fullCell: { position: 'relative' },
  // a short line from each match to the next round
  stub: { position: 'absolute', end: -28, top: CARD_H / 2 - 1, width: 28, height: 2 },
});
