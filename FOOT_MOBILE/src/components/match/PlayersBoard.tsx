import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { matchApi, type MatchDetail, type SquadPlayer, useLineups, useSquad } from '@/api/committeeMatch';
import { useCommitteeAction } from '@/api/committeeTournaments';
import { getApiErrorMessage } from '@/api/errors';
import { ArrowLeftRight, CircleDot, CircleX, Clock3, FileText, Hand, Plus, Shirt, Star, Target, Undo2, Whistle, X, Zap } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { Crest } from '@/components/tournament/Crest';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { countEvents, eventClock, eventKind, eventOrder, liveMinute, playerStats, splitSquad, toEventTime } from '@/utils/matchDay';
import { asciiDigits } from '@/utils/tournamentForm';

type Ids = { id: string; fixtureId: string };
export type Side = 'home' | 'away';
type Picked = { player: SquadPlayer; teamId: number; teamName: string; teamLogo?: string | null; bench: SquadPlayer[] };
export type Recorded = { id: number; text: string };

export function Mark({ kind }: { kind: 'yellow' | 'red' }): React.JSX.Element {
  const { colors } = useTheme();
  return <View style={[styles.cardMark, { backgroundColor: kind === 'red' ? colors.danger : colors.amber }]} />;
}

/** The icon an event is known by; cards are drawn as the card itself. */
export function EventIcon({ kind, color }: { kind: string; color: string }): React.JSX.Element {
  if (kind === 'yellow_card') return <Mark kind="yellow" />;
  if (kind === 'red_card') return <Mark kind="red" />;
  if (kind === 'second_yellow') {
    return (
      <View style={styles.cardPair}>
        <Mark kind="yellow" />
        <Mark kind="red" />
      </View>
    );
  }
  const Icon =
    kind === 'foul' ? Whistle : kind === 'other' ? FileText : kind === 'substitution' ? ArrowLeftRight : kind === 'own_goal' ? Undo2 : kind === 'missed_penalty' ? CircleX : kind === 'penalty_goal' ? Target : CircleDot;
  return <Icon size={22} color={color} />;
}

/** Photo, else the shirt number, else a shirt: never a stand-in face. */
function Face({ player, size }: { player: SquadPlayer; size: number }): React.JSX.Element {
  const { colors } = useTheme();
  const uri = resolveImageUrl(player.photo_thumbnail_url || player.photo_url);
  const box = { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.bgMuted };
  if (uri) return <Image source={{ uri }} style={box} accessibilityIgnoresInvertColors />;
  return (
    <View style={[box, styles.center]}>
      <Shirt size={size * 0.55} color={colors.textMuted} />
    </View>
  );
}

function NumberDot({ number, size }: { number?: number | null; size: number }): React.JSX.Element | null {
  const { colors } = useTheme();
  if (number == null) return null;
  return (
    <View style={[styles.number, { backgroundColor: colors.primary, minWidth: size, height: size }]}>
      <AppText color={colors.textOnPrimary} style={{ fontFamily: fontFamily.black, fontSize: size * 0.52, lineHeight: size * 0.8 }}>
        {number}
      </AppText>
    </View>
  );
}

const isKeeper = (player: SquadPlayer) => /goal|gk|حارس/i.test(player.position ?? '');

/** One team's squad for this match: who is on the pitch, who is on the bench, who may not play. */
export function useTeamSheet(ids: Ids, detail: MatchDetail | undefined, side: Side) {
  const team = side === 'home' ? detail?.home_team : detail?.away_team;
  const squad = useSquad(ids.id, team?.id);
  const lineups = useLineups(ids.id, ids.fixtureId);
  const teamEvents = (detail?.match?.events ?? []).filter((e) => e.team?.id === team?.id);
  const players = (squad.data?.players ?? []).filter((p) => p.in_squad);
  const starters = (lineups.data?.data[side] ?? []).filter((p) => p.is_starter).map((p) => p.player_id);
  const suspended = new Set((detail?.suspended_players ?? []).map((s) => s.player_id));
  const blocked = (id: number) => suspended.has(id) || playerStats(teamEvents, id).card === 'red';
  return { team, squad, players, blocked, ...splitSquad(players, teamEvents, starters) };
}

function PlayerCard({
  player,
  detail,
  blocked,
  subbedOut,
  selected,
  onPress,
}: {
  player: SquadPlayer;
  detail: MatchDetail;
  blocked: boolean;
  subbedOut: boolean;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  const { t } = useI18n();
  const counts = countEvents((detail.match?.events ?? []).filter((e) => e.player?.id === player.id));
  const best = detail.match?.player_of_the_match?.player_id === player.id;
  const nothing = !counts.goals && !counts.yellow && !counts.red && !subbedOut;
  const chip = (icon: React.ReactNode, count: number) =>
    count > 0 ? (
      <View style={styles.chipItem}>
        {icon}
        <AppText style={styles.chipText}>{count}</AppText>
      </View>
    ) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[player.name, player.number, blocked ? t('committee.live.blocked') : null].filter((x) => x != null).join(' ')}
      accessibilityState={{ disabled: blocked, selected }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surfaceCard, borderColor: pressed || selected ? colors.primary : colors.border, opacity: blocked ? 0.4 : 1 },
        selected && [styles.glow, { shadowColor: colors.primary }],
        pressed && styles.pressed,
      ]}
    >
      <Face player={player} size={58} />
      <View style={styles.cornerStart}>
        <NumberDot number={player.number} size={24} />
      </View>
      {best ? (
        <View style={styles.cornerEnd}>
          <Star size={16} color={colors.text} fill={colors.primary} />
        </View>
      ) : null}
      <AppText variant="captionBold" align="center" numberOfLines={1} style={styles.cardName}>
        {player.name}
      </AppText>
      {/* fixed height keeps every card the same size, with or without events */}
      <View style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
        {isKeeper(player) ? <Hand size={13} color={colors.textMuted} /> : null}
        {chip(<CircleDot size={13} color={colors.text} />, counts.goals)}
        {chip(<Mark kind="yellow" />, counts.yellow)}
        {chip(<Mark kind="red" />, counts.red)}
        {subbedOut ? <Undo2 size={13} color={colors.textMuted} /> : null}
        {nothing && !isKeeper(player) ? (
          <AppText style={styles.chipText} color={colors.textMuted}>
            —
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** One team: who is on the pitch, who is on the bench, and a quick way to add a missing player. */
function Team({
  ids,
  detail,
  side,
  selectedId,
  onPick,
}: {
  ids: Ids;
  detail: MatchDetail;
  side: Side;
  selectedId?: number;
  onPick: (picked: Picked) => void;
}): React.JSX.Element | null {
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const { team, squad, players, pitch, bench, subbedOut, blocked } = useTeamSheet(ids, detail, side);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  if (!team) return null;

  const add = () =>
    action.mutate(() => matchApi.addPlayers(ids.id, String(team.id), [{ name: name.trim() }]), {
      onSuccess: () => {
        setName('');
        setAdding(false);
      },
      onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
    });

  const grid = (list: SquadPlayer[]) => (
    <View style={styles.grid}>
      {list.map((player) => (
        <PlayerCard
          key={player.id}
          player={player}
          detail={detail}
          blocked={blocked(player.id)}
          subbedOut={subbedOut.has(player.id)}
          selected={selectedId === player.id}
          onPress={() =>
            onPick({ player, teamId: team.id, teamName: team.name, teamLogo: team.logo_url, bench: bench.filter((p) => p.id !== player.id && !blocked(p.id)) })
          }
        />
      ))}
    </View>
  );

  return (
    <View style={styles.block}>
      <View style={styles.row}>
        <AppText variant="captionBold" muted style={styles.flex}>
          {`${t('committee.live.pitch')} (${pitch.length})`}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('committee.live.addPlayer')} ${team.name}`}
          onPress={() => setAdding((v) => !v)}
          style={[styles.addButton, { borderColor: colors.border }]}
        >
          <Plus size={20} color={colors.text} />
        </Pressable>
      </View>

      {adding ? (
        <View style={styles.row}>
          <Input value={name} onChangeText={setName} placeholder={t('committee.live.playerName')} autoFocus containerStyle={styles.flex} onSubmitEditing={add} />
          <Button title={t('committee.squad.add')} disabled={!name.trim()} loading={action.isPending} onPress={add} />
        </View>
      ) : null}

      {squad.isLoading ? (
        <Loading variant="inline" />
      ) : squad.error ? (
        <ErrorState error={squad.error} onRetry={() => void squad.refetch()} />
      ) : players.length === 0 ? (
        <AppText variant="caption" muted align="center">
          {t('committee.squad.empty')}
        </AppText>
      ) : (
        <>
          {grid(pitch)}
          {bench.length > 0 ? (
            <>
              <AppText variant="captionBold" muted>{`${t('committee.live.bench')} (${bench.length})`}</AppText>
              {grid(bench)}
            </>
          ) : null}
        </>
      )}
    </View>
  );
}

// reading order from the right: goal first, as it is the one pressed most
const TILES = ['goal', 'yellow_card', 'red_card', 'substitution', 'foul', 'other'] as const;
const EXTRA = ['penalty_goal', 'own_goal', 'missed_penalty'] as const;

/** Tap a player, see what they did so far, tap what happened now: recorded with the current match minute. */
function EventSheet({
  ids,
  detail,
  picked,
  onClose,
  onRecorded,
}: {
  ids: Ids;
  detail: MatchDetail;
  picked: Picked;
  onClose: () => void;
  onRecorded: (recorded: Recorded) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const [bench, setBench] = useState(false);
  const [note, setNote] = useState('');
  // minute is read when the sheet opens; typing over it corrects a late entry
  const [now] = useState(() => liveMinute(detail.match ?? {}, Date.now()));
  const halfLength = detail.match?.half_duration_minutes || 45;
  const half = now?.half ?? 'first';
  const clockMinute = now ? now.minute + now.added_time + (half === 'second' ? halfLength : 0) : 1;
  const [minute, setMinute] = useState(String(clockMinute));
  const time = toEventTime(Number(asciiDigits(minute.trim() || 'x')), half, halfLength);

  const own = (detail.match?.events ?? [])
    .filter((e) => e.player?.id === picked.player.id || e.assist_player?.id === picked.player.id)
    .sort((a, b) => eventOrder(b) - eventOrder(a));
  const counts = countEvents(own.filter((e) => e.player?.id === picked.player.id));

  const record = (type: string, second?: SquadPlayer) => {
    if (!time || action.isPending) return;
    const { player, teamId } = picked;
    const booked = (detail.match?.events ?? []).some((e) => e.player?.id === player.id && (e.punishment === 'yellow' || e.type === 'yellow_card'));
    const card = type === 'yellow_card' ? (booked ? 'second_yellow' : 'yellow') : type === 'red_card' ? 'red' : null;
    const body = {
      type: card || type === 'foul' ? 'foul' : type,
      punishment: card ?? (type === 'foul' ? 'none' : undefined),
      team_id: teamId,
      player_id: type === 'other' ? null : player.id,
      assist_player_id: second?.id,
      half,
      ...time,
      description: note.trim() || player.name,
    };
    const label = card === 'second_yellow' ? t('committee.event.second_yellow') : t(`committee.event.${type}`);
    const text = `${label} - ${player.name}${second ? ` / ${second.name}` : ''} ${eventClock({ ...time, half }, halfLength)}`;
    action.mutate(() => matchApi.addEvent(ids.id, ids.fixtureId, body), {
      onSuccess: (res) => {
        buzz(true);
        onRecorded({ id: (res as { data: { id: number } }).data.id, text });
        onClose();
      },
      onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
    });
  };

  const off = !time || action.isPending;
  const stat = (icon: React.ReactNode, count: number, label: string) => (
    <View style={[styles.stat, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
      <View style={styles.statTop}>
        {icon}
        <AppText style={styles.statNumber}>{count}</AppText>
      </View>
      <AppText variant="caption" muted>
        {label}
      </AppText>
    </View>
  );
  const heading = (icon: React.ReactNode, title: string) => (
    <View style={styles.row}>
      {icon}
      <AppText variant="bodyBold" style={styles.flex}>
        {title}
      </AppText>
    </View>
  );

  return (
    <Modal visible bottom onClose={onClose} style={styles.sheet}>
      <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
      <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
        <View style={styles.row}>
          <View style={[styles.portrait, { borderColor: colors.primary, backgroundColor: colors.surfaceCard }]}>
            <Face player={picked.player} size={72} />
            <View style={styles.portraitNumber}>
              <NumberDot number={picked.player.number} size={34} />
            </View>
          </View>
          <View style={styles.flex}>
            <AppText variant="h2" numberOfLines={2}>
              {picked.player.name}
            </AppText>
            <View style={styles.team}>
              <Crest team={{ name: picked.teamName, logo_url: picked.teamLogo }} size={20} />
              <AppText variant="caption" muted numberOfLines={1} style={styles.shrink}>
                {picked.teamName}
              </AppText>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel', 'إلغاء')} onPress={onClose} style={[styles.close, { backgroundColor: colors.bgMuted }]}>
            <X size={20} color={colors.text} />
          </Pressable>
        </View>

        {bench ? (
          <>
            <AppText variant="bodyBold">{t('committee.event.playerIn')}</AppText>
            {picked.bench.length === 0 ? (
              <AppText variant="caption" muted align="center">
                {t('committee.live.noBench')}
              </AppText>
            ) : (
              <View style={styles.grid}>
                {picked.bench.map((player) => (
                  <Pressable
                    key={player.id}
                    accessibilityRole="button"
                    accessibilityLabel={player.name}
                    onPress={() => record('substitution', player)}
                    style={({ pressed }) => [styles.card, { backgroundColor: colors.surfaceCard, borderColor: colors.border }, pressed && styles.pressed]}
                  >
                    <Face player={player} size={52} />
                    <View style={styles.cornerStart}>
                      <NumberDot number={player.number} size={22} />
                    </View>
                    <AppText variant="captionBold" align="center" numberOfLines={1} style={styles.cardName}>
                      {player.name}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            )}
            <Button title={t('committee.live.back')} variant="ghost" onPress={() => setBench(false)} fullWidth />
          </>
        ) : (
          <>
            <View style={styles.row}>
              {stat(<CircleDot size={20} color={colors.text} />, counts.goals, t('committee.room.oneGoal'))}
              {stat(<Mark kind="yellow" />, counts.yellow, t('committee.room.oneYellow'))}
              {stat(<Mark kind="red" />, counts.red, t('committee.room.oneRed'))}
            </View>

            {heading(<Clock3 size={18} color={colors.text} />, t('committee.room.playerEvents'))}
            {own.length === 0 ? (
              <AppText variant="caption" muted align="center">
                {t('committee.room.noPlayerEvents')}
              </AppText>
            ) : (
              <View style={[styles.list, { backgroundColor: colors.surfaceCard }]}>
                {own.map((e) => (
                  <View key={e.id} style={styles.listRow}>
                    <View style={styles.listIcon}>
                      <EventIcon kind={eventKind(e)} color={colors.text} />
                    </View>
                    <AppText variant="body" style={styles.flex} numberOfLines={1}>
                      {t(`committee.event.${eventKind(e)}`, eventKind(e))}
                    </AppText>
                    <AppText style={styles.listClock}>{eventClock(e, halfLength)}</AppText>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.row}>
              {heading(<Zap size={18} color={colors.text} />, t('committee.room.newEvent'))}
              <View style={styles.flex} />
              <AppText variant="caption" muted>
                {t('committee.event.minute')}
              </AppText>
              <TextInput
                value={minute}
                onChangeText={setMinute}
                keyboardType="numeric"
                maxLength={3}
                selectTextOnFocus
                accessibilityLabel={t('committee.event.minute')}
                style={[styles.minuteInput, { color: colors.text, borderColor: time ? colors.border : colors.danger }]}
              />
            </View>

            <View style={styles.tiles}>
              {TILES.map((type) => (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  disabled={off}
                  onPress={() => (type === 'substitution' ? setBench(true) : record(type))}
                  style={({ pressed }) => [
                    styles.tile,
                    { borderColor: type === 'goal' ? colors.primary : colors.borderStrong, backgroundColor: pressed ? colors.primaryMuted : colors.surfaceCard, opacity: off ? 0.4 : 1 },
                    type === 'goal' && [styles.glow, { shadowColor: colors.primary }],
                    pressed && styles.pressed,
                  ]}
                >
                  {type === 'yellow_card' || type === 'red_card' ? (
                    <View style={[styles.bigCard, { backgroundColor: type === 'red_card' ? colors.danger : colors.amber }]} />
                  ) : (
                    <EventIcon kind={type} color={colors.text} />
                  )}
                  <AppText variant="captionBold" align="center">
                    {type === 'other' ? t('committee.room.note') : t(`committee.event.${type}`)}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <View style={[styles.row, styles.stretch]}>
              {EXTRA.map((type) => (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  disabled={off}
                  onPress={() => record(type)}
                  style={({ pressed }) => [styles.extra, { borderColor: colors.border, opacity: off ? 0.4 : 1 }, pressed && styles.pressed]}
                >
                  <AppText variant="caption" align="center">
                    {t(`committee.event.${type}`)}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <Input value={note} onChangeText={setNote} placeholder={t('committee.live.note')} maxLength={500} />
          </>
        )}
      </ScrollView>
    </Modal>
  );
}

/** What was just recorded, with one tap to take it back. Pinned by the screen so it stays in sight. */
export function UndoBar({ ids, last, onUndone }: { ids: Ids; last: Recorded; onUndone: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const undo = () =>
    action.mutate(() => matchApi.removeEvent(ids.id, ids.fixtureId, last.id), {
      onSuccess: () => {
        buzz();
        onUndone();
      },
      onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
    });

  return (
    <View style={[styles.undo, { backgroundColor: colors.bgMuted }]} accessibilityLiveRegion="polite">
      <AppText variant="captionBold" style={styles.flex}>
        {last.text}
      </AppText>
      <Button title={t('committee.live.undo')} size="sm" loading={action.isPending} onPress={undo} />
    </View>
  );
}

export function PlayersBoard({
  ids,
  detail,
  live,
  side,
  onRecorded,
}: {
  ids: Ids;
  detail: MatchDetail;
  live: boolean;
  side: Side;
  onRecorded: (recorded: Recorded) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const toast = useToast();
  const [picked, setPicked] = useState<Picked | null>(null);

  const onPick = (next: Picked) => {
    buzz();
    if (live) setPicked(next);
    else toast.show(t(detail.match?.status === 'finished' ? 'committee.live.finished' : 'committee.live.notRunning'), 'error');
  };

  return (
    <View style={styles.block}>
      {/* keyed so a half-typed new player never moves to the other team */}
      <Team key={side} ids={ids} detail={detail} side={side} selectedId={picked?.player.id} onPick={onPick} />
      {picked ? <EventSheet ids={ids} detail={detail} picked={picked} onClose={() => setPicked(null)} onRecorded={onRecorded} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  stretch: { alignItems: 'stretch' },
  center: { alignItems: 'center', justifyContent: 'center' },
  addButton: { width: 44, height: 44, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: '2%', rowGap: spacing.sm },
  card: { width: '23.5%', borderWidth: 1.5, borderRadius: radius.lg, alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: 4, gap: spacing.xs },
  glow: { borderWidth: 2, shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  pressed: { transform: [{ scale: 0.95 }] },
  cornerStart: { position: 'absolute', top: 4, start: 4 },
  cornerEnd: { position: 'absolute', top: 6, end: 6 },
  cardName: { alignSelf: 'stretch' },
  number: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 22, alignSelf: 'stretch', borderRadius: radius.full },
  chipItem: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  chipText: { fontFamily: fontFamily.extrabold, fontSize: 11, lineHeight: 16 },
  cardMark: { width: 11, height: 15, borderRadius: 3 },
  cardPair: { flexDirection: 'row', gap: 2 },
  bigCard: { width: 20, height: 28, borderRadius: 4 },
  sheet: { maxHeight: '92%' },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: spacing.sm },
  sheetContent: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xl },
  portrait: { width: 92, height: 92, borderWidth: 2, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  portraitNumber: { position: 'absolute', bottom: -8, end: -8 },
  team: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  close: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  stat: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, paddingVertical: spacing.sm },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statNumber: { fontFamily: fontFamily.black, fontSize: 24, lineHeight: 34 },
  list: { borderRadius: radius.lg, paddingHorizontal: spacing.md },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  listIcon: { width: 28, alignItems: 'center' },
  listClock: { fontFamily: fontFamily.extrabold, fontVariant: ['tabular-nums'] },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { width: '30%', flexGrow: 1, minHeight: 84, borderWidth: 1.5, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.xs },
  extra: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', padding: spacing.xs },
  minuteInput: { width: 60, height: 44, borderWidth: 1, borderRadius: radius.md, textAlign: 'center', fontFamily: fontFamily.extrabold, fontSize: 18 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, paddingHorizontal: spacing.md },
});
