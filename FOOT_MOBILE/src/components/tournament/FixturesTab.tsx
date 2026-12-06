import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueries } from '@tanstack/react-query';

import { type BracketRound, type DrawProposal, matchApi, type StatRow, useBracket, useStatistics } from '@/api/committeeMatch';
import {
  committeeApi,
  type CommitteeTournamentDetail,
  getFixtures,
  useTournamentFixtures,
  useTournamentStandings,
} from '@/api/committeeTournaments';
import { CalendarDays } from '@/components/icons';
import { buzz, LiveDot } from '@/components/match/Alive';
import { type CrestTeam, TeamBadge } from '@/components/tournament/Crest';
import { Panel } from '@/components/tournament/Panel';
import { type EditableFixture, ScheduleEditor } from '@/components/tournament/ScheduleEditor';
import { StandingsTable } from '@/components/tournament/StandingsTable';
import { useGroupColor } from '@/components/tournament/useGroupColor';
import { useRun } from '@/components/tournament/useRun';
import { useShareText } from '@/components/tournament/useShareText';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { type ScheduleRow, scheduleText } from '@/utils/schedule';

type View_ = 'fixtures' | 'bracket' | 'standings' | 'stats';

const WHEN = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } as const;

/** Sends the timetable to the teams; a PC browser without a share sheet gets it copied. */
function ShareSchedule({ title, rows }: { title: string; rows: ScheduleRow[] }): React.JSX.Element | null {
  const { t } = useI18n();
  const send = useShareText();
  if (rows.length === 0) return null;
  return (
    <Button title={t('committee.schedule.share')} variant="outline" onPress={() => void send(scheduleText(title, rows, t('committee.schedule.unset')))} fullWidth />
  );
}

interface FixtureLike {
  id: number;
  home_team?: CrestTeam | null;
  away_team?: CrestTeam | null;
  scheduled_at?: string | null;
  status?: string | null;
}

function MatchCard({
  tournamentId,
  fixture,
  score,
  status,
  caption,
  accent,
  onSchedule,
}: {
  tournamentId: number;
  fixture: FixtureLike;
  score: [number, number] | null;
  status: string;
  caption?: string | null;
  /** the group's colour */
  accent?: string;
  onSchedule: () => void;
}): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const router = useRouter();
  const { colors } = useTheme();
  const live = ['kickoff', 'first_half', 'halftime', 'second_half', 'extra_time', 'penalties'].includes(status);
  const when = fixture.scheduled_at ? formatDate(fixture.scheduled_at.replace(' ', 'T'), WHEN) : null;
  const tbd = t('committee.match.tbd');

  const home = fixture.home_team?.name ?? tbd;
  const away = fixture.away_team?.name ?? tbd;
  const statusText = t(`committee.matchStatus.${status}`, status);

  return (
    <View style={[styles.match, { backgroundColor: colors.surface, borderColor: live ? colors.primary : colors.surface }, accent ? { borderStartColor: accent, borderStartWidth: 6 } : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[home, score?.[0], away, score?.[1], statusText].filter(Boolean).join(' ')}
        onPress={() => {
          buzz();
          router.push({
            pathname: '/(committee)/tournaments/match',
            params: { id: String(tournamentId), fixtureId: String(fixture.id) },
          });
        }}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.teams}>
          <View style={styles.flex}>
            <TeamBadge team={fixture.home_team} fallback={tbd} />
          </View>
          <View style={styles.middle}>
            {/* separate texts, laid out like the teams, so each number stays beside its own team */}
            <View style={[styles.score, { backgroundColor: score ? colors.charcoal : colors.bgMuted }]}>
              {(score ? [score[0], '-', score[1]] : ['-']).map((part, index) => (
                <AppText key={index} variant="h3" color={score ? colors.textOnDark : colors.textMuted}>
                  {part}
                </AppText>
              ))}
            </View>
            <View style={styles.meta}>
              {live ? <LiveDot /> : null}
              <AppText variant="caption" muted align="center">
                {statusText}
              </AppText>
            </View>
          </View>
          <View style={styles.flex}>
            <TeamBadge team={fixture.away_team} fallback={tbd} />
          </View>
        </View>
        {when || caption ? (
          <AppText variant="caption" muted align="center" numberOfLines={2}>
            {[when, caption].filter(Boolean).join(' - ')}
          </AppText>
        ) : null}
      </Pressable>
      {['scheduled', 'warmup', 'postponed', 'cancelled'].includes(status) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('committee.match.edit')}: ${home} - ${away}`}
          onPress={() => {
            buzz();
            onSchedule();
          }}
          style={({ pressed }) => [styles.editMatch, { borderTopColor: colors.border }, pressed && { backgroundColor: colors.bgMuted }]}
        >
          <CalendarDays size={18} color={colors.text} />
          <AppText variant="captionBold">{t('committee.match.edit')}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const scoreText = (home: number | null | undefined, away: number | null | undefined, status: string): [number, number] | null =>
  status !== 'scheduled' && home != null && away != null ? [home, away] : null;

function Fixtures({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { run, busy } = useRun();
  const [editing, setEditing] = useState<EditableFixture | null>(null);
  const colorOf = useGroupColor(tournament);
  const query = useTournamentFixtures(tournament.id);
  if (query.isLoading) return <Loading variant="inline" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const fixtures = query.data?.data ?? [];
  if (fixtures.length === 0) {
    const league = tournament.tournament_format === 'league';
    const open = tournament.status !== 'completed' && tournament.status !== 'cancelled';
    return (
      <Panel title={t('committee.fixtures.empty')}>
        <AppText variant="caption" muted>
          {t('committee.schedule.hint')}
        </AppText>
        {open ? (
          <Button
            title={t('committee.schedule.auto')}
            variant="outline"
            loading={busy}
            onPress={() => run(() => committeeApi.generateFixtures(tournament.id, league ? 'league' : 'group'))}
            fullWidth
          />
        ) : null}
        {open && !league ? (
          <Button
            title={t('committee.schedule.manual')}
            variant="outline"
            disabled={busy}
            onPress={() => run(() => matchApi.layout(tournament.id))}
            fullWidth
          />
        ) : null}
      </Panel>
    );
  }
  const section = (matchday?: number | null) => (matchday ? `${t('committee.schedule.round')} ${matchday}` : '');
  const tbd = t('committee.match.tbd');
  // the server orders by matchday then group, so each heading appears once
  const rows = fixtures.map((f) => ({
    section: section(f.matchday),
    home: f.home_team?.name ?? tbd,
    away: f.away_team?.name ?? tbd,
    when: f.scheduled_at ? formatDate(f.scheduled_at.replace(' ', 'T'), WHEN) : null,
    stadium: f.stadium?.name,
  }));
  return (
    <>
      {fixtures.map((fixture, index) => {
        const status = fixture.match?.status ?? fixture.status ?? 'scheduled';
        const heading = rows[index].section;
        return (
          <View key={fixture.id} style={styles.block}>
            {heading && heading !== rows[index - 1]?.section ? <AppText variant="bodyBold">{heading}</AppText> : null}
            <MatchCard
              tournamentId={tournament.id}
              fixture={fixture}
              status={status}
              score={scoreText(fixture.match?.home_score, fixture.match?.away_score, status)}
              caption={[fixture.group?.name, fixture.stadium?.name].filter(Boolean).join(' - ')}
              accent={colorOf(fixture.group?.id)}
              onSchedule={() => setEditing(fixture)}
            />
          </View>
        );
      })}
      <ShareSchedule title={tournament.name} rows={rows} />
      <ScheduleEditor tournament={tournament} fixture={editing} onClose={() => setEditing(null)} />
    </>
  );
}

/** The champion is the winner of the final, once it has one. */
export function championName(rounds: BracketRound[]): string | null {
  const final = rounds.find((r) => r.stage === 'final')?.fixtures[0];
  if (!final?.winner_team_id) return null;
  const winner = [final.home_team, final.away_team].find((team) => team?.id === final.winner_team_id);
  return winner?.name ?? null;
}

export function Champion({ tournamentId }: { tournamentId: number }): React.JSX.Element | null {
  const { t } = useI18n();
  const name = championName(useBracket(tournamentId).data?.data ?? []);
  return name ? <Panel title={`${t('committee.bracket.champion')}: ${name}`} /> : null;
}

function Bracket({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { run, busy } = useRun();
  const query = useBracket(tournament.id);
  const [proposal, setProposal] = useState<DrawProposal['assignments'] | null>(null);
  const [editing, setEditing] = useState<EditableFixture | null>(null);
  // the bracket does not carry pitches; the fixtures list does, one round at a time
  const stadiums = useQueries({
    queries: (query.data?.data ?? []).map((round) => ({
      queryKey: ['committee', 'tournaments', tournament.id, 'fixtures', 'round', round.round_id],
      queryFn: () => getFixtures(tournament.id, { round_id: round.round_id }),
    })),
    combine: (results) => new Map(results.flatMap((r) => r.data?.data ?? []).map((f) => [f.id, f.stadium?.name])),
  });

  if (query.isLoading) return <Loading variant="inline" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const rounds = query.data?.data ?? [];
  const created = rounds.some((r) => r.fixtures.length > 0);
  const first = rounds.find((r) => r.fixtures.length > 0);
  const needsTeams = !!first && first.fixtures.every((f) => !f.home_team && !f.away_team && !f.bye_team);
  const running = tournament.status !== 'completed' && tournament.status !== 'cancelled';
  // before the start the pinned "start" button is the main one
  const variant = tournament.status === 'in_progress' ? 'primary' : 'outline';
  const tbd = t('committee.match.tbd');
  const rows = rounds.flatMap((round) =>
    round.fixtures
      .filter((f) => !f.bye_team)
      .map((f) => ({
        section: round.name,
        home: f.home_team?.name ?? tbd,
        away: f.away_team?.name ?? tbd,
        when: f.scheduled_at ? formatDate(f.scheduled_at.replace(' ', 'T'), WHEN) : null,
        stadium: stadiums.get(f.id),
      })),
  );

  return (
    <>
      <Champion tournamentId={tournament.id} />

      {!created && running ? (
        <Button
          title={t('committee.bracket.create')}
          variant={variant}
          loading={busy}
          onPress={() => run(() => matchApi.createBracket(tournament.id))}
          fullWidth
        />
      ) : null}

      {needsTeams && running ? (
        tournament.tournament_format === 'knockout_only' ? (
          <Button
            title={t('committee.bracket.fill')}
            variant={variant}
            loading={busy}
            onPress={() => run(() => matchApi.populateBracket(tournament.id))}
            fullWidth
          />
        ) : (
          <Button
            title={t('committee.bracket.propose')}
            variant={variant}
            loading={busy}
            onPress={() =>
              run(
                () => matchApi.proposeDraw(tournament.id),
                (res) => setProposal((res as { data: DrawProposal }).data.assignments),
              )
            }
            fullWidth
          />
        )
      ) : null}

      {rounds.map((round) =>
        round.fixtures.length === 0 ? null : (
          <View key={round.round_id} style={styles.block}>
            <AppText variant="h3">{round.name}</AppText>
            {round.fixtures.map((fixture) => {
              const status = fixture.status ?? 'scheduled';
              return (
                <MatchCard
                  key={fixture.id}
                  tournamentId={tournament.id}
                  fixture={fixture}
                  status={status}
                  score={scoreText(fixture.home_score, fixture.away_score, status)}
                  caption={fixture.bye_team ? `${t('committee.bracket.bye')}: ${fixture.bye_team.name}` : stadiums.get(fixture.id)}
                  onSchedule={() => setEditing(fixture)}
                />
              );
            })}
          </View>
        ),
      )}

      <ShareSchedule title={tournament.name} rows={rows} />
      <ScheduleEditor tournament={tournament} fixture={editing} onClose={() => setEditing(null)} />

      <Modal visible={!!proposal} onClose={() => setProposal(null)} title={t('committee.bracket.proposal')}>
        <View style={styles.block}>
          {(proposal ?? []).map((a) => (
            <AppText key={a.fixture_id} variant="body">
              {`${a.home_team?.name ?? t('committee.match.tbd')}  -  ${a.away_team?.name ?? t('committee.match.tbd')}`}
            </AppText>
          ))}
          <Button
            title={t('committee.bracket.confirm')}
            loading={busy}
            onPress={() => run(() => matchApi.confirmBracketDraw(tournament.id, proposal!), () => setProposal(null))}
            fullWidth
          />
        </View>
      </Modal>
    </>
  );
}

function Standings({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const query = useTournamentStandings(tournament.id);
  const colorOf = useGroupColor(tournament);
  if (query.isLoading) return <Loading variant="inline" />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <StandingsTable standings={query.data?.data} t={t} colorOf={colorOf} />;
}

function Statistics({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const query = useStatistics(tournament.id);
  if (query.isLoading) return <Loading variant="inline" />;
  const stats = query.data?.data;
  if (!stats) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const list = (title: string, rows: StatRow[]) =>
    rows.length === 0 ? null : (
      <Panel title={title}>
        <View style={styles.rows}>
          {rows.slice(0, 10).map((row) => (
            <View key={row.player_id} style={styles.stat}>
              <View style={styles.statRow}>
                <AppText variant="body" style={styles.flex} numberOfLines={1}>
                  {[row.name, row.team_name].filter(Boolean).join(' - ')}
                </AppText>
                <AppText variant="bodyBold">{row.count}</AppText>
              </View>
              {/* length against the leader of the same list; the number stays beside it */}
              <View style={[styles.track, { backgroundColor: colors.bgMuted }]}>
                <View style={[styles.bar, { backgroundColor: colors.primary, width: `${(100 * row.count) / Math.max(1, ...rows.map((r) => r.count))}%` }]} />
              </View>
            </View>
          ))}
        </View>
      </Panel>
    );

  return (
    <>
      <Panel title={`${t('committee.stats.matches')}: ${stats.summary.matches_played}`}>
        <AppText variant="caption" muted>
          {`${t('committee.stats.goals')}: ${stats.summary.total_goals} - ${t('committee.stats.average')}: ${stats.summary.average_goals_per_match}`}
        </AppText>
      </Panel>
      {list(t('committee.stats.scorers'), stats.top_scorers)}
      {list(t('committee.stats.assists'), stats.top_assists)}
      {list(t('committee.stats.yellow'), stats.yellow_cards)}
      {list(t('committee.stats.red'), stats.red_cards)}
    </>
  );
}

export function FixturesTab({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const format = tournament.tournament_format ?? '';
  const views: View_[] = [
    ...(format === 'knockout_only' ? [] : (['fixtures'] as const)),
    ...(format === 'knockout_only' || format === 'groups_knockout' ? (['bracket'] as const) : []),
    ...(format === 'knockout_only' ? [] : (['standings'] as const)),
    'stats',
  ];
  const [view, setView] = useState<View_>(views[0]);
  const Body = { fixtures: Fixtures, bracket: Bracket, standings: Standings, stats: Statistics }[view];

  return (
    <>
      <View style={[styles.views, { backgroundColor: colors.surface }]} accessibilityRole="tablist">
        {views.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === value }}
            onPress={() => {
              buzz();
              setView(value);
            }}
            style={[styles.view, view === value && { backgroundColor: colors.primary }]}
          >
            <AppText variant="captionBold" numberOfLines={1} color={view === value ? colors.textOnPrimary : colors.text}>
              {t(`committee.view.${value}`)}
            </AppText>
          </Pressable>
        ))}
      </View>
      <Body tournament={tournament} />
    </>
  );
}

const styles = StyleSheet.create({
  match: { borderRadius: radius.lg, borderWidth: 2, overflow: 'hidden' },
  card: { padding: spacing.sm, gap: spacing.xs },
  middle: { alignItems: 'center', gap: spacing.xs, minWidth: 76 },
  editMatch: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { transform: [{ scale: 0.98 }] },
  teams: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  score: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, minWidth: 64, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  block: { gap: spacing.sm },
  views: { flexDirection: 'row', borderRadius: radius.full, padding: spacing.xs, gap: spacing.xs },
  view: { flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, paddingHorizontal: spacing.sm },
  rows: { gap: spacing.sm },
  statRow: { flexDirection: 'row', gap: spacing.md },
  stat: { gap: spacing.xs },
  track: { height: 8, borderRadius: radius.full, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: radius.full },
  flex: { flex: 1 },
});
