import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getApiErrorMessage } from '@/api/errors';
import {
  type CommitteeTournamentDetail,
  useCommitteeTournament,
  useTournamentCancel,
  useTournamentRegistrationAction,
  useTournamentStart,
} from '@/api/committeeTournaments';
import { CalendarDays, MapPin } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { DrawTab } from '@/components/tournament/DrawTab';
import { Champion, FixturesTab } from '@/components/tournament/FixturesTab';
import { Panel } from '@/components/tournament/Panel';
import { type Stage, StageHeader } from '@/components/tournament/StageHeader';
import { TeamsTab } from '@/components/tournament/TeamsTab';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { barAction, nextStep, STAGES } from '@/utils/tournamentStep';
import { tr } from '@/i18n/tr';

type Action = 'open' | 'close' | 'start' | 'cancel';

const DIALOG: Record<Action, { title: string; description?: string; confirm: string; done: string }> = {
  open: { title: 'openTitle', confirm: 'openRegistration', done: 'openDone' },
  close: { title: 'closeTitle', confirm: 'closeRegistration', done: 'closeDone' },
  start: { title: 'startTitle', description: 'startDesc', confirm: 'start', done: 'startDone' },
  cancel: { title: 'cancelTitle', description: 'cancelDesc', confirm: 'cancel', done: 'cancelDone' },
};

/** What the tournament is, and the rarely needed controls; cancelling sits last, away from the next step. */
function Setup({ tournament, ask }: { tournament: CommitteeTournamentDetail; ask: (action: Action) => void }): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const day = (value: string) => formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' });
  const dates = [tournament.start_date, tournament.end_date].filter((v): v is string => !!v).map(day).join(' - ');
  const place = [tournament.stadium?.name, tournament.location].filter(Boolean).join(' - ');
  const status = tournament.status;

  return (
    <>
      <Panel>
        {tournament.description ? <AppText variant="body">{tournament.description}</AppText> : null}
        <View style={styles.info}>
          <CalendarDays size={18} color={colors.textMuted} />
          <AppText variant="body" style={styles.flex}>{dates || '-'}</AppText>
        </View>
        {place ? (
          <View style={styles.info}>
            <MapPin size={18} color={colors.textMuted} />
            <AppText variant="body" style={styles.flex}>{place}</AppText>
          </View>
        ) : null}
        {tournament.settings_editable ? (
          <Button
            title={t('committee.form.edit')}
            variant="outline"
            onPress={() => router.push({ pathname: '/(committee)/tournaments/edit', params: { id: String(tournament.id) } })}
            fullWidth
          />
        ) : null}
      </Panel>

      {['draft', 'open_for_registration'].includes(status) ? (
        <Button
          title={tr('دعوة الفرق')}
          onPress={() => router.push({ pathname: '/(committee)/tournaments/invitations', params: { id: String(tournament.id) } })}
          fullWidth
        />
      ) : null}
      {status === 'open_for_registration' ? (
        <Button title={t('tournaments.action.closeRegistration')} variant="outline" onPress={() => ask('close')} fullWidth />
      ) : null}
      {status === 'registration_closed' ? (
        <Button title={t('committee.reopen')} variant="outline" onPress={() => ask('open')} fullWidth />
      ) : null}
      {['draft', 'open_for_registration', 'registration_closed'].includes(status) ? (
        <Button title={t('tournaments.action.cancel')} variant="ghost" onPress={() => ask('cancel')} />
      ) : null}
    </>
  );
}

export default function TournamentDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tournamentId = Array.isArray(id) ? id[0] : id;
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();

  // null follows the tournament: the page moves on by itself when a step is finished
  const [picked, setPicked] = useState<Stage | null>(null);
  const [confirmAction, setConfirmAction] = useState<Action | null>(null);

  const detailQuery = useCommitteeTournament(tournamentId);
  const regAction = useTournamentRegistrationAction();
  const startAction = useTournamentStart();
  const cancelAction = useTournamentCancel();
  const tournament = detailQuery.data?.data;

  const runConfirm = (): void => {
    if (!tournamentId || !confirmAction) return;
    const action = confirmAction;
    const options = {
      onSuccess: () => {
        buzz(true);
        toast.show(t(`tournaments.action.${DIALOG[action].done}`), 'success');
        setConfirmAction(null);
        setPicked(null);
      },
      onError: (err: unknown) => {
        toast.show(getApiErrorMessage(err, t('tournaments.action.failed')), 'error');
        setConfirmAction(null);
      },
    };
    if (action === 'open' || action === 'close') regAction.mutate({ id: tournamentId, action }, options);
    else if (action === 'start') startAction.mutate(tournamentId, options);
    else cancelAction.mutate(tournamentId, options);
  };

  if (detailQuery.isLoading) {
    return (
      <Screen padded={false}>
        <View style={styles.content}>
          <Skeleton height={140} radiusValue={16} />
          <Skeleton height={200} radiusValue={16} />
        </View>
      </Screen>
    );
  }

  if (!tournament) {
    return (
      <Screen padded={false}>
        <ErrorState
          message={detailQuery.error ? getApiErrorMessage(detailQuery.error, t('tournaments.loadFailed', 'Could not load tournament')) : t('tournament.notFound', 'Tournament not found')}
          onRetry={() => void detailQuery.refetch()}
        />
      </Screen>
    );
  }

  const step = nextStep(tournament);
  const currentStage: Stage = STAGES[step?.stage ?? 0];
  const stage = picked ?? currentStage;
  const bar = barAction(tournament, STAGES.indexOf(stage));
  const BAR = {
    openRegistration: { title: t('tournaments.action.openRegistration'), press: () => setConfirmAction('open') },
    closeRegistration: { title: t('tournaments.action.closeRegistration'), press: () => setConfirmAction('close') },
    start: { title: t('tournaments.action.start'), press: () => setConfirmAction('start') },
    continue: { title: `${t('committee.next.go')}: ${t(`committee.stage.${currentStage}`)}`, press: () => setPicked(null) },
  };

  return (
    <Screen padded={false}>
      <StageHeader tournament={tournament} selected={stage} onSelect={setPicked} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {stage === 'setup' ? <Setup tournament={tournament} ask={setConfirmAction} /> : null}
        {stage === 'teams' ? <TeamsTab tournament={tournament} /> : null}
        {stage === 'draw' ? <DrawTab tournament={tournament} /> : null}
        {stage === 'matches' ? <FixturesTab tournament={tournament} /> : null}
        {stage === 'champion' ? (
          <>
            {tournament.status === 'completed' ? (
              <Champion tournamentId={tournament.id} />
            ) : (
              <AppText variant="body" muted align="center">
                {t('committee.champion.pending')}
              </AppText>
            )}
            <Button title={t('committee.champion.results')} variant="outline" onPress={() => setPicked('matches')} fullWidth />
          </>
        ) : null}
      </ScrollView>

      {bar ? (
        <View style={[styles.bar, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
          <Button
            title={BAR[bar].title}
            onPress={() => {
              buzz();
              BAR[bar].press();
            }}
            loading={regAction.isPending || startAction.isPending}
            fullWidth
          />
        </View>
      ) : null}

      <ConfirmationDialog
        visible={confirmAction != null}
        title={confirmAction ? t(`tournaments.action.${DIALOG[confirmAction].title}`) : ''}
        description={confirmAction && DIALOG[confirmAction].description ? t(`tournaments.action.${DIALOG[confirmAction].description}`) : undefined}
        confirmLabel={confirmAction ? t(`tournaments.action.${DIALOG[confirmAction].confirm}`) : ''}
        cancelLabel={t('common.cancel', 'إلغاء')}
        destructive={confirmAction === 'cancel'}
        loading={regAction.isPending || startAction.isPending || cancelAction.isPending}
        onConfirm={runConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.sm, paddingBottom: spacing.lg, gap: spacing.sm },
  bar: { padding: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
});
