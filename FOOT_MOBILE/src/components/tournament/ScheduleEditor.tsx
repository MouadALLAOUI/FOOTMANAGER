import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { matchApi } from '@/api/committeeMatch';
import { type CommitteeTournamentDetail, useTournamentTeams } from '@/api/committeeTournaments';
import { ArrowLeftRight, ChevronDown, CircleDot, CircleX, Clock, Share2, Undo2, Users, X } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { ScheduleForm } from '@/components/match/ScheduleForm';
import { ActionTile } from '@/components/tournament/ActionTile';
import { type CrestTeam, TeamBadge } from '@/components/tournament/Crest';
import { useRun } from '@/components/tournament/useRun';
import { useShareText } from '@/components/tournament/useShareText';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { scheduleText } from '@/utils/schedule';

export interface EditableFixture {
  id: number;
  home_team?: CrestTeam | null;
  away_team?: CrestTeam | null;
  group?: { id: number } | null;
  stadium?: { id: number; name?: string } | null;
  scheduled_at?: string | null;
  status?: string | null;
  match?: { status?: string | null } | null;
}

const SIDES = ['home', 'away'] as const;
type Side = (typeof SIDES)[number];
type Picked = Record<Side, number | null>;

/** Who plays, by hand: tap a place, then tap a crest. Folded once both are known. */
function Teams({ tournament, fixture }: { tournament: CommitteeTournamentDetail; fixture: EditableFixture }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { run, busy } = useRun();
  const teams = (useTournamentTeams(tournament.id).data?.data ?? []).flatMap((row) =>
    row.team?.id != null && (!fixture.group || row.group?.id === fixture.group.id) ? [row.team] : [],
  );
  const [saved, setSaved] = useState<Picked>({ home: fixture.home_team?.id ?? null, away: fixture.away_team?.id ?? null });
  const [picked, setPicked] = useState(saved);
  const [side, setSide] = useState<Side>(saved.home != null && saved.away == null ? 'away' : 'home');
  const [open, setOpen] = useState(saved.home == null || saved.away == null);
  const changed = SIDES.filter((s) => picked[s] !== saved[s]);
  const teamAt = (s: Side) => teams.find((team) => team.id === picked[s]);

  // a team can only be on one side: picking the other side's team swaps the two
  const pick = (id: number | null) => {
    const other: Side = side === 'home' ? 'away' : 'home';
    setPicked((now) => ({ ...now, [other]: id != null && now[other] === id ? now[side] : now[other], [side]: id }));
    if (id != null && picked[other] == null) setSide(other);
  };

  return (
    <View style={[styles.teams, { backgroundColor: colors.bgMuted }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.line}>
        <Users size={20} color={colors.text} />
        <AppText variant="bodyBold" style={styles.flex}>
          {t('committee.schedule.teams')}
        </AppText>
        <View style={open ? styles.turned : null}>
          <ChevronDown size={20} color={colors.textMuted} />
        </View>
      </Pressable>
      {open ? (
        <>
          <AppText variant="caption" muted>
            {t('committee.schedule.tapTeam')}
          </AppText>
          <View style={styles.slots}>
            {SIDES.map((s) => (
              <Pressable
                key={s}
                accessibilityRole="radio"
                aria-checked={side === s}
                accessibilityLabel={`${t(`committee.schedule.${s}`)}: ${teamAt(s)?.name ?? t('committee.match.tbd')}`}
                onPress={() => {
                  buzz();
                  setSide(s);
                }}
                style={[styles.slot, { backgroundColor: colors.surface, borderColor: side === s ? colors.primary : colors.surface }]}
              >
                <AppText variant="caption" muted>
                  {t(`committee.schedule.${s}`)}
                </AppText>
                <TeamBadge team={teamAt(s)} fallback={t('committee.match.tbd')} />
              </Pressable>
            ))}
          </View>
          <View style={styles.grid}>
            {teams.map((team) => {
              const used = SIDES.some((s) => picked[s] === team.id);
              return (
                <Pressable
                  key={team.id}
                  accessibilityRole="button"
                  accessibilityLabel={team.name}
                  accessibilityState={{ selected: used }}
                  onPress={() => {
                    buzz();
                    pick(team.id!);
                  }}
                  style={({ pressed }) => [styles.choice, { backgroundColor: colors.surface, borderColor: used ? colors.primary : colors.surface }, pressed && styles.pressed]}
                >
                  <TeamBadge team={team} size={44} />
                </Pressable>
              );
            })}
          </View>
          {picked[side] != null ? <Button title={t('committee.match.tbd')} variant="ghost" onPress={() => pick(null)} /> : null}
        </>
      ) : null}
      {changed.length > 0 ? (
        <Button
          title={t('committee.schedule.saveTeams')}
          variant="secondary"
          loading={busy}
          onPress={() =>
            run(
              () => matchApi.assignSlots(tournament.id, changed.map((s) => ({ id: fixture.id, side: s, team_id: picked[s] }))),
              () => setSaved(picked),
            )
          }
          fullWidth
        />
      ) : null}
    </View>
  );
}

/** Everything about one match before it is played: who, when, where, and calling it off. */
function Editor({
  tournament,
  fixture,
  onClose,
}: {
  tournament: CommitteeTournamentDetail;
  fixture: EditableFixture;
  onClose: () => void;
}): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const share = useShareText();
  const { run, busy } = useRun();
  const [asking, setAsking] = useState<'postpone' | 'cancel' | null>(null);
  const tbd = t('committee.match.tbd');
  const status = fixture.match?.status ?? fixture.status ?? 'scheduled';
  const off = status === 'postponed' || status === 'cancelled';
  const { home_team: home, away_team: away } = fixture;
  const id = String(tournament.id);
  const fixtureId = String(fixture.id);
  // league pairings are managed by the server's own rules
  const byHand = tournament.tournament_format !== 'league';
  const act = (call: () => Promise<unknown>) => run(call, onClose);

  const message = () =>
    scheduleText(
      tournament.name,
      [
        {
          section: off ? t(`committee.matchStatus.${status}`, status) : '',
          home: home?.name ?? tbd,
          away: away?.name ?? tbd,
          when: fixture.scheduled_at
            ? formatDate(fixture.scheduled_at.replace(' ', 'T'), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
            : null,
          stadium: fixture.stadium?.name,
        },
      ],
      t('committee.schedule.unset'),
    );

  const actions = (
    <View style={styles.actions}>
      {off ? <ActionTile icon={Undo2} label={t('committee.match.restore')} disabled={busy} onPress={() => act(() => matchApi.restore(id, fixtureId))} /> : null}
      {!off && byHand && home?.id != null && away?.id != null ? (
        <ActionTile
          icon={ArrowLeftRight}
          label={t('committee.match.swapSides')}
          disabled={busy}
          onPress={() =>
            act(() =>
              matchApi.assignSlots(tournament.id, [
                { id: fixture.id, side: 'home', team_id: away.id! },
                { id: fixture.id, side: 'away', team_id: home.id! },
              ]),
            )
          }
        />
      ) : null}
      {off ? null : <ActionTile icon={Clock} label={t('committee.match.postpone')} disabled={busy} onPress={() => setAsking('postpone')} />}
      {status === 'cancelled' ? null : (
        <ActionTile icon={CircleX} danger label={t('committee.match.cancel')} disabled={busy} onPress={() => setAsking('cancel')} />
      )}
      <ActionTile icon={Share2} label={t('committee.match.share')} onPress={() => void share(message())} />
      <ActionTile
        icon={CircleDot}
        label={t('committee.match.openPage')}
        onPress={() => {
          onClose();
          router.push({ pathname: '/(committee)/tournaments/match', params: { id, fixtureId } });
        }}
      />
    </View>
  );

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.charcoal }]}>
        <View style={styles.line}>
          <AppText variant="captionBold" color={colors.primary} style={styles.flex}>
            {[t('committee.match.edit'), status === 'scheduled' ? null : t(`committee.matchStatus.${status}`, status)].filter(Boolean).join(' - ')}
          </AppText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close', 'إغلاق')} onPress={onClose} style={styles.close}>
            <X size={24} color={colors.textOnDark} />
          </Pressable>
        </View>
        <View style={styles.versus}>
          <View style={styles.flex}>
            <TeamBadge team={home} fallback={tbd} color={colors.textOnDark} />
          </View>
          <AppText variant="h2" color={colors.textOnDark}>
            -
          </AppText>
          <View style={styles.flex}>
            <TeamBadge team={away} fallback={tbd} color={colors.textOnDark} />
          </View>
        </View>
      </View>
      {/* a cancelled match has to be restored before it can be dated again */}
      {status === 'cancelled' ? (
        <View style={styles.body}>{actions}</View>
      ) : (
        <ScheduleForm
          scroll
          tournamentId={id}
          fixtureId={fixtureId}
          scheduledAt={fixture.scheduled_at}
          stadiumId={fixture.stadium?.id}
          defaultDate={tournament.start_date}
          onSaved={onClose}
        >
          {actions}
          {byHand ? <Teams tournament={tournament} fixture={fixture} /> : null}
        </ScheduleForm>
      )}
      <ConfirmationDialog
        visible={!!asking}
        title={asking ? t(`committee.match.${asking}`) : ''}
        description={asking === 'postpone' ? t('committee.match.postponeDesc') : `${home?.name ?? tbd} - ${away?.name ?? tbd}`}
        confirmLabel={t('common.confirm', 'تأكيد')}
        cancelLabel={t('common.cancel', 'إلغاء')}
        destructive={asking === 'cancel'}
        loading={busy}
        onConfirm={() => {
          if (asking) {
            const call = matchApi[asking];
            act(() => call(id, fixtureId));
          }
          setAsking(null);
        }}
        onCancel={() => setAsking(null)}
      />
    </>
  );
}

export function ScheduleEditor({
  tournament,
  fixture,
  onClose,
}: {
  tournament: CommitteeTournamentDetail;
  fixture: EditableFixture | null;
  onClose: () => void;
}): React.JSX.Element {
  return (
    <Modal visible={!!fixture} onClose={onClose} bottom>
      {fixture ? <Editor key={fixture.id} tournament={tournament} fixture={fixture} onClose={onClose} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.md, paddingTop: spacing.xs, gap: spacing.xs },
  versus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { padding: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  teams: { borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  turned: { transform: [{ rotate: '180deg' }] },
  slots: { flexDirection: 'row', gap: spacing.sm },
  slot: { flex: 1, alignItems: 'center', gap: spacing.xs, borderWidth: 3, borderRadius: radius.md, padding: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choice: { width: '31%', borderWidth: 2, borderRadius: radius.md, padding: spacing.xs },
  pressed: { transform: [{ scale: 0.96 }] },
  flex: { flex: 1 },
});
