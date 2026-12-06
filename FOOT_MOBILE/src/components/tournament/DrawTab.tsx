import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  committeeApi,
  type CommitteeTournamentDetail,
  type CommitteeTournamentTeam,
  type DrawGroup,
  useTournamentDraw,
  useTournamentTeams,
} from '@/api/committeeTournaments';
import { Pencil } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { TeamBadge } from '@/components/tournament/Crest';
import { Panel } from '@/components/tournament/Panel';
import { PotDrawSheet } from '@/components/tournament/PotDrawSheet';
import { TeamMenu } from '@/components/tournament/TeamMenu';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/spacing';
import { groupColor } from '@/utils/groups';
import { hasGroups } from '@/utils/tournamentForm';

type Confirm = { title: string; call: () => Promise<unknown>; destructive?: boolean };

export function DrawTab({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const format = tournament.tournament_format ?? '';
  const hasFixtures = (tournament.stats?.fixtures ?? 0) > 0;

  if (hasGroups(format)) return <GroupDraw tournament={tournament} />;

  return (
    <View style={styles.block}>
      <AppText variant="body" muted align="center">
        {t(format === 'league' ? 'committee.draw.league' : 'committee.draw.knockout')}
      </AppText>
      {format === 'league' && tournament.settings_editable && !hasFixtures ? (
        <Generate tournament={tournament} stage="league" />
      ) : null}
    </View>
  );
}

function Generate({ tournament, stage }: { tournament: CommitteeTournamentDetail; stage: 'group' | 'league' }): React.JSX.Element {
  const { t } = useI18n();
  const { run, busy } = useRun();
  return (
    <Button
      title={t('committee.draw.generate')}
      loading={busy}
      onPress={() => run(() => committeeApi.generateFixtures(tournament.id, stage))}
      fullWidth
    />
  );
}

function GroupDraw({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { run, busy } = useRun();
  const draw = useTournamentDraw(tournament.id);
  const teamsQuery = useTournamentTeams(tournament.id);
  const [selected, setSelected] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<DrawGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [seeding, setSeeding] = useState(false);

  if (draw.isLoading || teamsQuery.isLoading) return <Loading variant="inline" />;
  const failed = draw.error ?? teamsQuery.error;
  if (failed) {
    return (
      <ErrorState
        error={failed}
        onRetry={() => {
          void draw.refetch();
          void teamsQuery.refetch();
        }}
      />
    );
  }

  const groups = draw.data?.data ?? [];
  const teams = teamsQuery.data?.data ?? [];
  const confirmed = !!tournament.draw_confirmed_at;
  const editable = !!tournament.settings_editable;
  const canMove = editable && !confirmed;
  const hasFixtures = (tournament.stats?.fixtures ?? 0) > 0;
  const unassigned = teams.filter((item) => !item.group);
  const groupIds = groups.map((g) => g.group_id);
  const perGroup = tournament.group_mode === 'free' ? 0 : (tournament.teams_per_group ?? 0);
  const isFull = (count: number) => perGroup > 0 && count >= perGroup;
  const colorOf = (group: DrawGroup) =>
    isFull(inGroup(group.group_id).length) || confirmed ? groupColor(group.group_id, groupIds) : undefined;
  const inGroup = (groupId: number) =>
    teams
      .filter((item) => item.group?.id === groupId)
      .sort((a, b) => (a.group_position ?? 0) - (b.group_position ?? 0));

  if (teams.length === 0) {
    return (
      <AppText variant="body" muted align="center">
        {t('committee.draw.noTeams')}
      </AppText>
    );
  }

  const row = (item: CommitteeTournamentTeam) => (
    <Pressable
      key={item.team?.id}
      onPress={() => {
        buzz();
        setSelected(item.team?.id ?? null);
      }}
      accessibilityRole="button"
      accessibilityLabel={item.team?.name}
      style={({ pressed }) => [styles.team, pressed && styles.pressed]}
    >
      <TeamBadge team={item.team} />
    </Pressable>
  );

  return (
    <View style={styles.block}>
      {confirmed ? (
        <AppText variant="bodyBold" align="center">
          {t('committee.draw.confirmed')}
        </AppText>
      ) : null}

      {editable && confirmed && !hasFixtures ? <Generate tournament={tournament} stage="group" /> : null}

      {/* on top: with many groups the button would otherwise be a long scroll away */}
      {canMove && unassigned.length === 0 ? (
        <Button
          title={t('committee.draw.confirm')}
          loading={busy}
          onPress={() => run(() => committeeApi.confirmDraw(tournament.id))}
          fullWidth
        />
      ) : null}

      {canMove ? (
        <Button
          title={t('committee.draw.auto')}
          variant={unassigned.length > 0 ? 'primary' : 'outline'}
          loading={busy}
          onPress={() => setConfirm({ title: t('committee.draw.autoTitle'), call: () => committeeApi.autoDraw(tournament.id) })}
          fullWidth
        />
      ) : null}

      {/* seeding needs a fixed set of groups: a free draw keeps an empty one open */}
      {canMove && perGroup > 0 ? (
        <Button title={t('committee.draw.pots')} variant="outline" onPress={() => setSeeding(true)} fullWidth />
      ) : null}

      {unassigned.length > 0 ? (
        <Panel title={`${t('committee.draw.unassigned')} (${unassigned.length})`}>
          <View style={styles.members}>{unassigned.map(row)}</View>
        </Panel>
      ) : null}

      {groups.map((group) => {
        const members = inGroup(group.group_id);
        const color = colorOf(group);
        const ink = color ?? colors.text;
        return (
          <View key={group.group_id} style={[styles.group, { backgroundColor: colors.surface }]}>
            <View style={[styles.stripe, { backgroundColor: color ?? colors.border }]} />
            <View style={styles.groupHead}>
              <AppText variant="h3" color={ink} numberOfLines={1} style={styles.teamName} accessibilityRole="header">
                {group.name}
              </AppText>
              <AppText variant="captionBold" muted>
                {perGroup ? `${members.length}/${perGroup}` : members.length}
              </AppText>
              {tournament.status !== 'completed' && tournament.status !== 'cancelled' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('committee.draw.rename')}: ${group.name}`}
                  onPress={() => {
                    setRenaming(group);
                    setGroupName(group.name);
                  }}
                  style={styles.icon}
                >
                  <Pencil size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.members}>{members.map(row)}</View>
          </View>
        );
      })}

      {canMove ? (
        <>
          {unassigned.length < teams.length ? (
            <Button
              title={t('committee.draw.reset')}
              variant="ghost"
              onPress={() =>
                setConfirm({ title: t('committee.draw.resetTitle'), call: () => committeeApi.resetDraw(tournament.id), destructive: true })
              }
              fullWidth
            />
          ) : null}
        </>
      ) : null}

      {editable && confirmed && !hasFixtures ? (
        <>
          <Button
            title={t('committee.draw.unlock')}
            variant="outline"
            loading={busy}
            onPress={() => run(() => committeeApi.unconfirmDraw(tournament.id))}
            fullWidth
          />
        </>
      ) : null}

      <TeamMenu tournament={tournament} teamId={selected} onClose={() => setSelected(null)} />

      <PotDrawSheet
        visible={seeding}
        tournamentId={tournament.id}
        teams={teams}
        groupIds={groupIds}
        perGroup={perGroup}
        onClose={() => setSeeding(false)}
      />

      <Modal visible={!!renaming} onClose={() => setRenaming(null)} title={t('committee.draw.rename')}>
        <View style={styles.block}>
          <Input label={t('committee.draw.groupName')} value={groupName} onChangeText={setGroupName} maxLength={60} />
          <Button
            title={t('committee.form.save')}
            disabled={!groupName.trim()}
            loading={busy}
            onPress={() => {
              const groupId = renaming!.group_id;
              run(() => committeeApi.renameGroup(tournament.id, groupId, groupName.trim()), () => setRenaming(null));
            }}
            fullWidth
          />
        </View>
      </Modal>

      <ConfirmationDialog
        visible={!!confirm}
        title={confirm?.title ?? ''}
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
  block: { gap: spacing.md },
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  stripe: { height: 6 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingStart: spacing.md, minHeight: 48 },
  members: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, padding: spacing.sm },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  team: { width: '31%', borderRadius: radius.md, padding: spacing.xs },
  pressed: { transform: [{ scale: 0.96 }] },
  teamName: { flex: 1 },
});
