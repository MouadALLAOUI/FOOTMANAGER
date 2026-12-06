import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  matchApi,
  type MatchDetail,
  useMatchDetail,
} from '@/api/committeeMatch';
import { useCommitteeTournament, useTournamentDraw } from '@/api/committeeTournaments';
import { Art } from '@/components/art/Art';
import { BarChart3, CalendarDays, ChevronDown, FileText, Flag, Info, Pause, Play, Plus, Shirt, Timer, Trash2, Trophy, Whistle } from '@/components/icons';
import { buzz, LiveDot, ScoreDigit } from '@/components/match/Alive';
import { EventIcon, PlayersBoard, type Recorded, type Side, UndoBar, useTeamSheet } from '@/components/match/PlayersBoard';
import { RefereeNotes } from '@/components/match/RefereeNotes';
import { ScheduleForm } from '@/components/match/ScheduleForm';
import { Crest, TeamBadge } from '@/components/tournament/Crest';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { groupColor } from '@/utils/groups';
import { canOfferFinish, clockNow, countEvents, eventClock, eventKind, eventOrder, liveMinute, needsPenalties } from '@/utils/matchDay';
import { asciiDigits } from '@/utils/tournamentForm';

type Ids = { id: string; fixtureId: string };
type Confirm = { title: string; description?: string; call: () => Promise<unknown>; destructive?: boolean };
type Ask = (confirm: Confirm) => void;

// minutes a referee can add to the running half
const ADDED = [0, 1, 2, 3, 4, 5, 6, 8, 10, 15];

const LIVE = ['kickoff', 'first_half', 'halftime', 'second_half', 'extra_time', 'penalties'];

const toNumber = (text: string): number => (text.trim() === '' ? NaN : Number(asciiDigits(text.trim())));
const isScore = (n: number) => Number.isInteger(n) && n >= 0 && n <= 99;

function Panel({ title, children }: { title?: string; children: React.ReactNode }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface }]}>
      {title ? <AppText variant="h3">{title}</AppText> : null}
      {children}
    </View>
  );
}

function ScoreInputs({
  value,
  onChange,
  labels,
}: {
  value: [string, string];
  onChange: (value: [string, string]) => void;
  labels: [string, string];
}): React.JSX.Element {
  return (
    <View style={styles.row}>
      {[0, 1].map((i) => (
        <Input
          key={i}
          label={labels[i]}
          value={value[i]}
          onChangeText={(text) => onChange(i === 0 ? [text, value[1]] : [value[0], text])}
          keyboardType="numeric"
          maxLength={2}
          containerStyle={styles.flex}
        />
      ))}
    </View>
  );
}

/** Final score: end a live match, record a result without live tracking, or correct a finished one. */
function ResultForm({
  ids,
  detail,
  mode,
  ask,
}: {
  ids: Ids;
  detail: MatchDetail;
  mode: 'finish' | 'direct' | 'correct';
  ask: Ask;
}): React.JSX.Element {
  const { t } = useI18n();
  const match = detail.match;
  const text = (n: number | null | undefined) => (n == null ? '' : String(n));
  const [score, setScore] = useState<[string, string]>(
    mode === 'correct' ? [text(match?.home_score), text(match?.away_score)] : ['', ''],
  );
  const [pens, setPens] = useState<[string, string]>([text(match?.home_penalties), text(match?.away_penalties)]);

  const names: [string, string] = [detail.home_team?.name ?? '', detail.away_team?.name ?? ''];
  const home = mode === 'finish' ? (match?.home_score ?? 0) : toNumber(score[0]);
  const away = mode === 'finish' ? (match?.away_score ?? 0) : toNumber(score[1]);
  const scored = isScore(home) && isScore(away);
  const penalties = scored && needsPenalties(detail.round?.stage, home, away);
  const [homePens, awayPens] = pens.map(toNumber);
  const ready = scored && (!penalties || (isScore(homePens) && isScore(awayPens) && homePens !== awayPens));
  // a corrected result that no longer needs penalties has to clear the old ones (the server stores 0-0)
  const stale = mode === 'correct' && match?.home_penalties != null;
  const extra = penalties
    ? { home_penalties: homePens, away_penalties: awayPens }
    : stale
      ? { home_penalties: null, away_penalties: null }
      : {};

  const label = t(mode === 'finish' ? 'committee.match.finish' : mode === 'direct' ? 'committee.match.saveScore' : 'committee.match.correct');
  const call = () => {
    if (mode === 'finish') return matchApi.update(ids.id, ids.fixtureId, { status: 'finished', ...extra });
    const body = { home_score: home, away_score: away, ...extra };
    return mode === 'direct'
      ? matchApi.storeScore(ids.id, ids.fixtureId, body)
      : matchApi.update(ids.id, ids.fixtureId, { ...body, status: 'finished', force: true });
  };

  return (
    <View style={styles.block}>
      {mode !== 'finish' ? <ScoreInputs value={score} onChange={setScore} labels={names} /> : null}
      {penalties ? (
        <>
          <AppText variant="caption" muted>
            {t('committee.match.penaltiesNeeded')}
          </AppText>
          <ScoreInputs value={pens} onChange={setPens} labels={names} />
        </>
      ) : null}
      <Button
        title={label}
        disabled={!ready}
        onPress={() => ask({ title: label, description: `${names[0]}: ${home}\n${names[1]}: ${away}`, call })}
        fullWidth
      />
    </View>
  );
}

function Controls({ ids, detail, ask }: { ids: Ids; detail: MatchDetail; ask: Ask }): React.JSX.Element | null {
  const { t } = useI18n();
  const { run, busy } = useRun();
  const [direct, setDirect] = useState(false);
  const status = detail.match?.status ?? 'scheduled';
  const { id, fixtureId } = ids;

  if (status === 'finished') {
    return (
      <Panel title={t('committee.match.correctTitle')}>
        <ResultForm ids={ids} detail={detail} mode="correct" ask={ask} />
      </Panel>
    );
  }

  let body: React.JSX.Element;
  if (status === 'postponed' || status === 'cancelled') {
    body = <Button title={t('committee.match.restore')} loading={busy} onPress={() => run(() => matchApi.restore(id, fixtureId))} fullWidth />;
  } else if (status === 'scheduled' || status === 'warmup') {
    body = (
      <>
        <Button title={t('committee.match.start')} loading={busy} onPress={() => run(() => matchApi.start(id, fixtureId))} fullWidth />
        <Button title={t('committee.match.direct')} variant="outline" onPress={() => setDirect((v) => !v)} fullWidth />
        {direct ? <ResultForm ids={ids} detail={detail} mode="direct" ask={ask} /> : null}
        <View style={styles.row}>
          <Button
            title={t('committee.match.postpone')}
            variant="ghost"
            onPress={() => ask({ title: t('committee.match.postpone'), call: () => matchApi.postpone(id, fixtureId) })}
          />
          <Button
            title={t('committee.match.cancel')}
            variant="ghost"
            onPress={() => ask({ title: t('committee.match.cancel'), destructive: true, call: () => matchApi.cancel(id, fixtureId) })}
          />
        </View>
      </>
    );
  } else {
    return null;
  }

  return <View style={styles.block}>{body}</View>;
}

function Events({ ids, detail, ask }: { ids: Ids; detail: MatchDetail; ask: Ask }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const match = detail.match;
  const halfLength = match?.half_duration_minutes ?? 45;
  const events = [...(match?.events ?? [])].sort((a, b) => eventOrder(b) - eventOrder(a));
  const live = LIVE.includes(match?.status ?? '');

  return (
    <Panel title={t('committee.match.events')}>
      {events.length === 0 ? (
        <AppText variant="caption" muted align="center">
          {t('committee.match.noEvents')}
        </AppText>
      ) : (
        <View>
          {events.map((e, i) => {
            const kind = eventKind(e);
            const label = t(`committee.event.${kind}`, kind);
            const clock = eventClock(e, halfLength);
            const who = [e.player?.name, e.assist_player?.name].filter(Boolean).join(' / ');
            return (
              <View key={e.id} style={[styles.event, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                <AppText style={styles.clock}>{clock}</AppText>
                <View style={styles.eventIcon}>
                  <EventIcon kind={kind} color={colors.text} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyBold" numberOfLines={1}>
                    {who || label}
                  </AppText>
                  <AppText variant="caption" muted numberOfLines={2}>
                    {[who ? label : null, e.team?.name].filter(Boolean).join(' - ')}
                  </AppText>
                </View>
                {live ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t('committee.event.delete')} ${clock} ${label}`}
                    onPress={() =>
                      ask({
                        title: t('committee.event.delete'),
                        description: `${clock} ${label}`,
                        destructive: true,
                        call: () => matchApi.removeEvent(ids.id, ids.fixtureId, e.id),
                      })
                    }
                    style={({ pressed }) => [styles.delete, { opacity: pressed ? 0.5 : 1 }]}
                  >
                    <Trash2 size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Panel>
  );
}

/** Minutes and seconds of the running half, with the minute this half should end under it. */
function Clock({ match }: { match: NonNullable<MatchDetail['match']> }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const second = match.status === 'second_half';
  const halfLength = match.half_duration_minutes || 45;
  const since = Date.parse((second ? match.second_half_started_at : match.kicked_off_at || match.started_at) ?? '');
  const running = !!liveMinute(match, now) && Number.isFinite(since) && match.status !== 'extra_time' && match.status !== 'penalties';
  const total = running ? Math.max(0, Math.floor((clockNow(match, now) - since) / 1000)) + (second ? halfLength * 60 : 0) : 0;
  const added = (second ? match.second_half_extra_minutes : match.first_half_extra_minutes) ?? 0;
  const paused = running && !!match.clock_paused_at;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={[styles.timer, { borderColor: paused ? colors.amber : colors.primary, backgroundColor: colors.surface }]}>
      <View style={styles.timerTop}>
        <Timer size={20} color={colors.text} />
        <AppText style={running ? styles.clockText : styles.clockWord}>
          {running ? `${pad(Math.floor(total / 60))}:${pad(total % 60)}` : t(`committee.matchStatus.${match.status}`, match.status ?? '')}
        </AppText>
      </View>
      {running ? (
        <AppText variant="caption" muted align="center">
          {[`${pad(halfLength * (second ? 2 : 1))}:00${added ? ` +${added}` : ''}`, paused ? t('committee.room.paused') : null].filter(Boolean).join(' - ')}
        </AppText>
      ) : null}
    </View>
  );
}

/** One team in the switcher above the players: crest, name, how many are on the pitch. */
function TeamSwitch({ ids, detail, side, active, onPress }: { ids: Ids; detail: MatchDetail; side: Side; active: boolean; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  const { team, squad, pitch } = useTeamSheet(ids, detail, side);
  const ink = active ? colors.textOnPrimary : colors.text;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.switch, { backgroundColor: active ? colors.primary : colors.surfaceCard }]}
    >
      {team ? <Crest team={team} size={28} /> : null}
      <AppText variant="captionBold" color={ink} numberOfLines={1} style={styles.shrink}>
        {team?.name}
      </AppText>
      {squad.data ? <AppText variant="captionBold" color={ink}>{`(${pitch.length})`}</AppText> : null}
    </Pressable>
  );
}

/** The two teams side by side, counted from the recorded events; goals come from the score. */
function Statistics({ detail }: { detail: MatchDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const events = detail.match?.events ?? [];
  const of = (teamId?: number) => countEvents(events.filter((e) => e.team?.id === teamId));
  const home = { ...of(detail.home_team?.id), goals: detail.match?.home_score ?? 0 };
  const away = { ...of(detail.away_team?.id), goals: detail.match?.away_score ?? 0 };
  return (
    <Panel>
      <View style={styles.row}>
        <TeamBadge team={detail.home_team} size={36} fallback={t('committee.match.tbd')} />
        <View style={styles.flex} />
        <TeamBadge team={detail.away_team} size={36} fallback={t('committee.match.tbd')} />
      </View>
      {(['goals', 'yellow', 'red', 'fouls', 'substitutions'] as const).map((key) => {
        const most = Math.max(1, home[key], away[key]);
        return (
          <View key={key} style={styles.compare}>
            <View style={styles.compareHead}>
              <AppText style={styles.compareNumber}>{home[key]}</AppText>
              <AppText variant="caption" muted align="center" style={styles.flex}>
                {t(`committee.room.${key}`)}
              </AppText>
              <AppText style={styles.compareNumber}>{away[key]}</AppText>
            </View>
            <View style={styles.compareBars}>
              {[home[key], away[key]].map((value, i) => (
                <View key={i} style={[styles.track, { backgroundColor: colors.bgMuted }, i === 0 && styles.fromMiddle]}>
                  <View style={[styles.fill, { backgroundColor: i === 0 ? colors.primary : colors.textMuted, width: `${(100 * value) / most}%` }]} />
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </Panel>
  );
}

function Schedule({ ids, detail }: { ids: Ids; detail: MatchDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(!detail.scheduled_at);

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={styles.disclosure}
      >
        <CalendarDays size={20} color={colors.text} />
        <AppText variant="h3" style={styles.flex}>
          {t('committee.match.schedule')}
        </AppText>
        <View style={open ? styles.turned : null}>
          <ChevronDown size={20} color={colors.textMuted} />
        </View>
      </Pressable>
      <View style={!open && styles.hidden}>
        <ScheduleForm tournamentId={ids.id} fixtureId={ids.fixtureId} scheduledAt={detail.scheduled_at} />
      </View>
    </View>
  );
}

const TABS = [
  ['stats', BarChart3],
  ['lineup', Shirt],
  ['events', CalendarDays],
  ['notes', FileText],
  ['info', Info],
] as const;
type Tab = (typeof TABS)[number][0];

export default function MatchScreen(): React.JSX.Element {
  const ids = useLocalSearchParams<Ids>();
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const { run, busy } = useRun();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [tab, setTab] = useState<Tab>('lineup');
  const [last, setLast] = useState<Recorded | null>(null);
  const [side, setSide] = useState<Side>('home');
  const [finishing, setFinishing] = useState(false);
  const [adding, setAdding] = useState(false);
  // re-read the clock so the end-match action appears on its own
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  const query = useMatchDetail(ids.id, ids.fixtureId);
  const detail = query.data?.data;
  const tournament = useCommitteeTournament(ids.id).data?.data;
  const groups = useTournamentDraw(ids.id, !!detail?.group).data?.data ?? [];

  if (query.isLoading) return <Loading />;
  if (!detail) {
    return (
      <Screen>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const match = detail.match;
  const status = match?.status ?? 'scheduled';
  const live = LIVE.includes(status);
  const finished = status === 'finished';
  const decided = !!detail.home_team && !!detail.away_team;
  const accent = detail.group ? groupColor(detail.group.id, groups.map((g) => g.group_id)) : undefined;
  const when = detail.scheduled_at
    ? formatDate(detail.scheduled_at.replace(' ', 'T'), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;

  const crest = (team: MatchDetail['home_team']) => (
    <View style={styles.flex}>
      <TeamBadge team={team} size={64} color={colors.text} fallback={t('committee.match.tbd')} />
    </View>
  );

  // bottom bar: each button works only in the state the server accepts it
  const firstHalf = status === 'kickoff' || status === 'first_half';
  const halftime = status === 'halftime';
  const canFinish = !!match && canOfferFinish(match, now);
  const endHalf = () => {
    buzz();
    if (firstHalf) setConfirm({ title: t('committee.match.halftime'), call: () => matchApi.update(ids.id, ids.fixtureId, { status: 'halftime' }) });
    else if (halftime) run(() => matchApi.secondHalf(ids.id, ids.fixtureId));
    else toast.show(t('committee.room.lastHalf'), 'error');
  };
  // the server stops the clock only while a half is being played
  const playing = firstHalf || status === 'second_half';
  const paused = playing && !!match?.clock_paused_at;
  const added = (firstHalf ? match?.first_half_extra_minutes : match?.second_half_extra_minutes) ?? 0;
  const clock = (body: { paused?: boolean; added_minutes?: number }) => {
    buzz();
    run(() => matchApi.clock(ids.id, ids.fixtureId, body));
  };
  const PauseIcon = paused ? Play : Pause;
  const pauseLabel = t(paused ? 'committee.room.resume' : 'committee.room.pause');
  const roundButton = (label: string, Icon: typeof Flag, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !playing || busy }}
      disabled={!playing || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: colors.surface }, !playing && styles.dim, pressed && styles.pressed]}
    >
      <Icon size={24} color={colors.text} />
    </Pressable>
  );
  const finish = () => {
    buzz();
    const home = match?.home_score ?? 0;
    const away = match?.away_score ?? 0;
    // a level knockout match needs its penalties first; otherwise straight to the confirmation
    if (needsPenalties(detail.round?.stage, home, away)) setFinishing(true);
    else
      setConfirm({
        title: t('committee.room.endMatch'),
        description: `${detail.home_team?.name}: ${home}\n${detail.away_team?.name}: ${away}`,
        call: () =>
          // a correction may leave an old shoot-out behind; the server stores 0-0 for null
          matchApi.update(ids.id, ids.fixtureId, {
            status: 'finished',
            ...(match?.home_penalties != null ? { home_penalties: null, away_penalties: null } : {}),
          }),
      });
  };
  const bar = (label: string, Icon: typeof Flag, fill: string, ink: string, onPress: () => void, dim: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: dim }}
      disabled={dim && Icon !== Flag}
      onPress={onPress}
      style={({ pressed }) => [styles.barButton, { backgroundColor: fill }, dim && styles.dim, pressed && styles.pressed]}
    >
      <Icon size={22} color={ink} />
      <AppText variant="captionBold" align="center" color={ink} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Screen padded={false}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.meta}>
            <View style={[styles.pill, { borderColor: live ? colors.primary : colors.borderStrong, backgroundColor: live ? colors.primary : colors.surface }]}>
              {live ? <LiveDot color={colors.textOnPrimary} /> : null}
              <AppText variant="captionBold" color={live ? colors.textOnPrimary : colors.textMuted}>
                {live ? t('committee.room.live') : t(`committee.matchStatus.${status}`, status)}
              </AppText>
            </View>
            <View style={[styles.competition, { backgroundColor: colors.surfaceCard }]}>
              <Trophy size={16} color={colors.text} />
              <AppText variant="captionBold" numberOfLines={1} style={styles.shrink}>
                {[tournament?.name, detail.round?.name].filter(Boolean).join(' - ')}
              </AppText>
            </View>
            {detail.group ? (
              <View style={[styles.groupChip, { backgroundColor: accent ?? colors.darkGray }]}>
                <AppText variant="captionBold" color={colors.textOnDark}>
                  {detail.group.name}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={[styles.stage, { backgroundColor: colors.surface }]}>
            <View style={StyleSheet.absoluteFill}>
              <Art scene="scorePitch" ink={{ fg: colors.text, accent: colors.primary, mute: colors.border, bg: colors.surface }} />
            </View>
            <View style={styles.board}>
              {crest(detail.home_team)}
              <View style={styles.middle}>
                {/* separate texts so each score stays on its team's side in either direction; the box stays charcoal so lime digits read */}
                <View style={[styles.scoreBox, { backgroundColor: colors.charcoal }]}>
                  {live || finished ? (
                    <>
                      <ScoreDigit size={52} value={match?.home_score ?? 0} />
                      <AppText style={styles.dash} color={colors.textOnDark}>-</AppText>
                      <ScoreDigit size={52} value={match?.away_score ?? 0} />
                    </>
                  ) : (
                    <AppText style={styles.dash} color={colors.textOnDark}>-</AppText>
                  )}
                </View>
                <AppText variant="captionBold" align="center">
                  {t(`committee.matchStatus.${status}`, status)}
                </AppText>
              </View>
              {crest(detail.away_team)}
            </View>
            {(match?.home_penalties ?? 0) + (match?.away_penalties ?? 0) > 0 ? (
              <AppText variant="captionBold" align="center">
                {`${t('committee.match.penalties')}: ${match?.home_penalties} - ${match?.away_penalties}`}
              </AppText>
            ) : null}
            {!live && when ? (
              <AppText variant="caption" align="center" muted>
                {when}
              </AppText>
            ) : null}
          </View>

          {live && match ? (
            <View style={styles.timerRow}>
              {roundButton(t('committee.room.addTime'), Plus, () => setAdding(true))}
              <Clock match={match} />
              {roundButton(pauseLabel, PauseIcon, () => clock({ paused: !paused }))}
            </View>
          ) : null}

          {!live && !finished && decided ? <Controls key={status} ids={ids} detail={detail} ask={setConfirm} /> : null}

          <View style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="tablist">
            {TABS.map(([value, Icon], i) => {
              const color = tab === value ? colors.text : colors.textMuted;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === value }}
                  onPress={() => setTab(value)}
                  style={[styles.tab, i > 0 && { borderStartWidth: 1, borderStartColor: colors.border }]}
                >
                  <Icon size={22} color={color} />
                  <AppText variant="caption" align="center" numberOfLines={1} color={color}>
                    {t(`committee.room.${value}`)}
                  </AppText>
                  <View style={[styles.underline, tab === value && { backgroundColor: colors.primary }]} />
                </Pressable>
              );
            })}
          </View>

          {tab === 'lineup' ? (
            decided ? (
              <>
                <View style={[styles.switches, { backgroundColor: colors.bgMuted }]} accessibilityRole="tablist">
                  {(['home', 'away'] as const).map((value) => (
                    <TeamSwitch key={value} ids={ids} detail={detail} side={value} active={side === value} onPress={() => setSide(value)} />
                  ))}
                </View>
                <PlayersBoard ids={ids} detail={detail} side={side} live={live && !halftime} onRecorded={setLast} />
              </>
            ) : (
              <AppText variant="caption" muted align="center">
                {t('committee.match.tbd')}
              </AppText>
            )
          ) : null}
          {tab === 'stats' ? <Statistics detail={detail} /> : null}
          {tab === 'events' ? <Events ids={ids} detail={detail} ask={setConfirm} /> : null}
          {tab === 'notes' ? (
            status !== 'cancelled' && status !== 'postponed' ? (
              <RefereeNotes ids={ids} detail={detail} />
            ) : (
              <AppText variant="caption" muted align="center">
                {t('committee.room.noNotes')}
              </AppText>
            )
          ) : null}
          {tab === 'info' ? (
            <>
              <Panel>
                {(
                  [
                    ['competition', tournament?.name],
                    ['round', detail.round?.name],
                    ['group', detail.group?.name],
                    ['when', when],
                  ] as const
                ).map(([key, value]) =>
                  value ? (
                    <View key={key} style={styles.infoRow}>
                      <AppText variant="caption" muted>
                        {t(`committee.room.${key}`)}
                      </AppText>
                      <AppText variant="bodyBold" style={styles.shrink}>
                        {value}
                      </AppText>
                    </View>
                  ) : null,
                )}
              </Panel>
              {finished && decided ? <Controls ids={ids} detail={detail} ask={setConfirm} /> : null}
              {!live && !finished && status !== 'cancelled' ? <Schedule key={detail.scheduled_at ?? ''} ids={ids} detail={detail} /> : null}
            </>
          ) : null}
        </ScrollView>
      </Screen>

      {last && live ? <UndoBar ids={ids} last={last} onUndone={() => setLast(null)} /> : null}
      {live && decided && canFinish ? (
        <View style={[styles.finishRow, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            onPress={finish}
            style={({ pressed }) => [styles.finishButton, { borderColor: colors.dangerPressed }, pressed && styles.pressed]}
          >
            <Whistle size={22} color={colors.dangerPressed} />
            <AppText variant="bodyBold" color={colors.dangerPressed}>
              {t('committee.room.endMatch')}
            </AppText>
          </Pressable>
        </View>
      ) : null}
      {live && decided ? (
        <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {bar(pauseLabel, PauseIcon, colors.primary, colors.textOnPrimary, () => clock({ paused: !paused }), !playing || busy)}
          {bar(halftime ? t('committee.match.secondHalf') : t('committee.room.endHalf'), Flag, colors.amber, colors.charcoal, endHalf, !firstHalf && !halftime)}
        </View>
      ) : null}

      {/* closes before the confirmation opens: two modals must not stack */}
      <Modal visible={finishing && canFinish} onClose={() => setFinishing(false)} title={t('committee.room.endMatch')}>
        <ResultForm
          ids={ids}
          detail={detail}
          mode="finish"
          ask={(next) => {
            setFinishing(false);
            setConfirm(next);
          }}
        />
      </Modal>
      <Modal visible={adding && playing} onClose={() => setAdding(false)} title={t('committee.room.addedTitle')}>
        <View style={styles.minutes}>
          {ADDED.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityState={{ selected: n === added }}
              onPress={() => {
                setAdding(false);
                clock({ added_minutes: n });
              }}
              style={({ pressed }) => [styles.minute, { backgroundColor: n === added ? colors.primary : colors.surfaceCard }, pressed && styles.pressed]}
            >
              <AppText variant="bodyBold" color={n === added ? colors.textOnPrimary : colors.text}>
                {n ? `+${n}` : '0'}
              </AppText>
            </Pressable>
          ))}
        </View>
      </Modal>
      <ConfirmationDialog
        visible={!!confirm}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmLabel={t('common.confirm', 'تأكيد')}
        cancelLabel={t('common.cancel', 'إلغاء')}
        destructive={confirm?.destructive}
        loading={busy}
        onConfirm={() => {
          if (confirm) run(confirm.call);
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, padding: spacing.sm, paddingBottom: spacing['2xl'] },
  block: { gap: spacing.md },
  hidden: { display: 'none' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  competition: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, maxWidth: '100%', borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  groupChip: { borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  stage: { borderRadius: radius.xl, overflow: 'hidden', paddingTop: spacing.md, paddingBottom: spacing.xl, paddingHorizontal: spacing.sm, gap: spacing.xs },
  board: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  middle: { alignItems: 'center', gap: spacing.xs },
  scoreBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.xl, paddingHorizontal: spacing.lg },
  dash: { fontFamily: fontFamily.black, fontSize: 32, lineHeight: 52 },
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  round: { width: 48, height: 48, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  dim: { opacity: 0.45 },
  minutes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  minute: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  timer: { minWidth: 156, borderWidth: 2, borderRadius: radius.xl, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, alignItems: 'center' },
  timerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  clockText: { fontFamily: fontFamily.black, fontSize: 24, lineHeight: 34, fontVariant: ['tabular-nums'] },
  clockWord: { fontFamily: fontFamily.extrabold, fontSize: 18, lineHeight: 36 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, paddingTop: spacing.sm },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', gap: 2 },
  underline: { height: 3, width: '60%', borderRadius: 2 },
  switches: { flexDirection: 'row', borderRadius: radius.lg, padding: spacing.xs, gap: spacing.xs },
  switch: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 48, borderRadius: radius.md, paddingHorizontal: spacing.xs },
  bar: { flexDirection: 'row', gap: spacing.sm, padding: spacing.sm, borderTopWidth: 1 },
  finishRow: { padding: spacing.sm, paddingBottom: spacing.xs, borderTopWidth: 1 },
  finishButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 52, borderWidth: 2, borderRadius: radius.lg },
  barButton: { flex: 1, minHeight: 60, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: spacing.xs },
  panel: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  compare: { gap: spacing.xs },
  compareHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  compareNumber: { fontFamily: fontFamily.black, minWidth: 28, textAlign: 'center' },
  compareBars: { flexDirection: 'row', gap: spacing.xs },
  track: { flex: 1, height: 8, borderRadius: radius.full, overflow: 'hidden', flexDirection: 'row' },
  fromMiddle: { justifyContent: 'flex-end' },
  fill: { height: '100%', borderRadius: radius.full },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  event: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, minHeight: 56 },
  clock: { width: 48, fontFamily: fontFamily.extrabold, fontVariant: ['tabular-nums'] },
  eventIcon: { width: 28, alignItems: 'center' },
  delete: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  disclosure: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  turned: { transform: [{ rotate: '180deg' }] },
});
