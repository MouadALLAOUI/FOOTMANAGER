import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useBracket } from '@/api/committeeMatch';
import {
  committeeApi,
  type CommitteeTeamBrief,
  type CommitteeTournamentDetail,
  useTournamentDraw,
  useTournamentFixtures,
  useTournamentTeams,
} from '@/api/committeeTournaments';
import { Banknote, CalendarDays, Pencil, Phone, Trash2, Users, X } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { ActionTile } from '@/components/tournament/ActionTile';
import { TeamBadge } from '@/components/tournament/Crest';
import { type EditableFixture, ScheduleEditor } from '@/components/tournament/ScheduleEditor';
import { TeamSheet } from '@/components/tournament/TeamSheet';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { groupColor } from '@/utils/groups';
import { hasGroups } from '@/utils/tournamentForm';

const WHEN = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } as const;

/** Everything the committee can do with one team, wherever the team is pressed. */
export function TeamMenu({
  tournament,
  teamId,
  onClose,
}: {
  tournament: CommitteeTournamentDetail;
  teamId: number | null;
  onClose: () => void;
}): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const { run, busy } = useRun();
  const format = tournament.tournament_format ?? '';
  const teams = useTournamentTeams(tournament.id).data?.data ?? [];
  const groups = useTournamentDraw(tournament.id, hasGroups(format)).data?.data ?? [];
  const fixtures = useTournamentFixtures(tournament.id).data?.data ?? [];
  const rounds = useBracket(tournament.id).data?.data ?? [];
  const [sheet, setSheet] = useState<{ team: CommitteeTeamBrief; phone?: string | null } | null>(null);
  const [removing, setRemoving] = useState<{ id: number; name: string } | null>(null);
  const [editing, setEditing] = useState<EditableFixture | null>(null);

  // looked up by id so the menu shows the result of its own actions
  const row = teams.find((item) => item.team?.id === teamId);
  const team = row?.team;
  const phone = team?.manager_phone || row?.contact_phone;
  const running = tournament.status !== 'completed' && tournament.status !== 'cancelled';
  const editable = !!tournament.settings_editable;
  const confirmed = !!tournament.draw_confirmed_at;
  const hasFixtures = (tournament.stats?.fixtures ?? 0) > 0;
  const groupIds = groups.map((g) => g.group_id);
  const perGroup = tournament.group_mode === 'free' ? 0 : (tournament.teams_per_group ?? 0);
  const membersOf = (groupId: number) => teams.filter((item) => item.group?.id === groupId);

  const matches = [
    ...fixtures.map((f) => ({ ...f, status: f.match?.status ?? f.status, label: f.group?.name })),
    ...rounds.flatMap((r) => r.fixtures.map((f) => ({ ...f, stadium: null, group: null, label: r.name }))),
  ].filter((f) => f.home_team?.id === teamId || f.away_team?.id === teamId);

  const move = (groupId: number | null) => {
    if (teamId != null) run(() => committeeApi.moveTeam(tournament.id, teamId, groupId));
  };

  return (
    <>
      <Modal visible={!!team} onClose={onClose} bottom>
        {row && team ? (
          <>
            <View style={[styles.head, { backgroundColor: colors.charcoal }]}>
              <View style={styles.icon} />
              <View style={styles.identity}>
                <TeamBadge team={team} size={80} color={colors.textOnDark} />
                <View style={styles.chips}>
                  {row.group ? (
                    <View style={[styles.chip, { backgroundColor: groupColor(row.group.id, groupIds) ?? colors.darkGray }]}>
                      <AppText variant="captionBold" color={colors.textOnDark}>
                        {row.group.name}
                      </AppText>
                    </View>
                  ) : null}
                  {team.city ? (
                    <AppText variant="caption" color={colors.textOnDark}>
                      {team.city}
                    </AppText>
                  ) : null}
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.close', 'إغلاق')} onPress={onClose} style={styles.icon}>
                <X size={24} color={colors.textOnDark} />
              </Pressable>
            </View>

            <ScrollView style={styles.shrink} contentContainerStyle={styles.body}>
              <View style={styles.actions}>
                <ActionTile
                  icon={Users}
                  label={t('committee.squad.title')}
                  onPress={() => {
                    onClose();
                    router.push({
                      pathname: '/(committee)/tournaments/squad',
                      params: { id: String(tournament.id), teamId: String(team.id), name: team.name },
                    });
                  }}
                />
                {/* the server only lets the committee edit teams it created itself */}
                {team.is_free && running ? (
                  <ActionTile
                    icon={Pencil}
                    label={t('committee.team.edit')}
                    onPress={() => {
                      onClose();
                      setSheet({ team, phone: row.contact_phone });
                    }}
                  />
                ) : null}
                {phone ? <ActionTile icon={Phone} label={t('committee.teams.call')} onPress={() => void Linking.openURL(`tel:${phone}`)} /> : null}
                {tournament.requires_registration_fee ? (
                  <ActionTile
                    icon={Banknote}
                    label={t(row.payment_status === 'completed' ? 'committee.teams.unmarkPaid' : 'committee.teams.markPaid')}
                    disabled={busy}
                    onPress={() =>
                      run(() =>
                        row.payment_status === 'completed'
                          ? committeeApi.unmarkPaid(tournament.id, team.id)
                          : committeeApi.markPaid(tournament.id, team.id),
                      )
                    }
                  />
                ) : null}
                {editable ? (
                  <ActionTile
                    icon={Trash2}
                    danger
                    label={t('committee.teams.remove')}
                    onPress={() => {
                      onClose();
                      setRemoving({ id: team.id, name: team.name });
                    }}
                  />
                ) : null}
              </View>
              {!team.is_free ? (
                <AppText variant="caption" muted>
                  {t('committee.teams.notFree')}
                </AppText>
              ) : null}

              {groups.length > 0 && editable ? (
                <View style={styles.section}>
                  <AppText variant="h3" accessibilityRole="header">
                    {t('committee.draw.moveTo')}
                  </AppText>
                  {confirmed ? (
                    <>
                      <AppText variant="caption" muted>
                        {t(hasFixtures ? 'committee.teams.moveClosed' : 'committee.teams.moveLocked')}
                      </AppText>
                      {hasFixtures ? null : (
                        <Button
                          title={t('committee.draw.unlock')}
                          variant="outline"
                          loading={busy}
                          onPress={() => run(() => committeeApi.unconfirmDraw(tournament.id))}
                          fullWidth
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <View style={styles.actions}>
                        {groups.map((g) => {
                          const count = membersOf(g.group_id).length;
                          const here = row.group?.id === g.group_id;
                          const full = !here && perGroup > 0 && count >= perGroup;
                          const color = groupColor(g.group_id, groupIds);
                          return (
                            <Pressable
                              key={g.group_id}
                              accessibilityRole="button"
                              accessibilityLabel={`${t('committee.draw.moveTo')} ${g.name}`}
                              accessibilityState={{ selected: here, disabled: full || busy }}
                              disabled={full || here || busy}
                              onPress={() => {
                                buzz();
                                move(g.group_id);
                              }}
                              style={[styles.target, { backgroundColor: color, borderColor: here ? colors.primary : color, opacity: full ? 0.4 : 1 }]}
                            >
                              <AppText variant="bodyBold" color={colors.textOnDark} numberOfLines={1}>
                                {g.name}
                              </AppText>
                              <AppText variant="caption" color={colors.textOnDark}>
                                {full ? t('committee.draw.full') : perGroup ? `${count}/${perGroup}` : String(count)}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </View>
                      {row.group ? (
                        <Button title={t('committee.draw.unassigned')} variant="ghost" disabled={busy} onPress={() => move(null)} fullWidth />
                      ) : null}
                    </>
                  )}
                </View>
              ) : null}

              <View style={styles.section}>
                <AppText variant="h3" accessibilityRole="header">
                  {t('committee.teams.matches')}
                </AppText>
                {matches.length === 0 ? (
                  <AppText variant="caption" muted>
                    {t('committee.teams.noMatches')}
                  </AppText>
                ) : null}
                {matches.map((f) => {
                  const rival = f.home_team?.id === teamId ? f.away_team : f.home_team;
                  const when = f.scheduled_at ? formatDate(f.scheduled_at.replace(' ', 'T'), WHEN) : t('committee.schedule.unset');
                  const open = !f.status || ['scheduled', 'warmup', 'postponed', 'cancelled'].includes(f.status);
                  const name = rival?.name ?? t('committee.match.tbd');
                  return (
                    <View key={f.id} style={styles.match}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${name} ${when}`}
                        onPress={() => {
                          onClose();
                          router.push({ pathname: '/(committee)/tournaments/match', params: { id: String(tournament.id), fixtureId: String(f.id) } });
                        }}
                        style={[styles.rival, { backgroundColor: colors.bgMuted }]}
                      >
                        <View style={styles.rivalCrest}>
                          <TeamBadge team={rival} size={40} fallback={t('committee.match.tbd')} />
                        </View>
                        <AppText variant="caption" muted style={styles.flex}>
                          {[f.label, when, f.stadium?.name].filter(Boolean).join(' - ')}
                        </AppText>
                      </Pressable>
                      {open ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${t('committee.match.schedule')}: ${name}`}
                          onPress={() => {
                            onClose();
                            setEditing(f);
                          }}
                          style={[styles.calendar, { backgroundColor: colors.bgMuted }]}
                        >
                          <CalendarDays size={20} color={colors.text} />
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </>
        ) : null}
      </Modal>

      <TeamSheet
        visible={!!sheet}
        tournamentId={tournament.id}
        team={sheet?.team ?? null}
        phone={sheet?.phone}
        existing={teams}
        onClose={() => setSheet(null)}
      />
      <ScheduleEditor tournament={tournament} fixture={editing} onClose={() => setEditing(null)} />
      <ConfirmationDialog
        visible={!!removing}
        title={`${t('committee.teams.remove')}: ${removing?.name ?? ''}`}
        description={t('committee.teams.removeDesc')}
        confirmLabel={t('committee.teams.remove')}
        cancelLabel={t('common.cancel', 'إلغاء')}
        destructive
        loading={busy}
        onConfirm={() => {
          if (removing) run(() => committeeApi.removeTeam(tournament.id, removing.id));
          setRemoving(null);
        }}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.sm },
  identity: { flex: 1, alignItems: 'center', gap: spacing.xs },
  rivalCrest: { width: 96 },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  chip: { borderRadius: radius.full, paddingHorizontal: spacing.sm },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shrink: { flexShrink: 1 },
  body: { padding: spacing.md, gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  section: { gap: spacing.sm },
  target: { width: '31%', flexGrow: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 3, paddingHorizontal: spacing.xs },
  match: { flexDirection: 'row', gap: spacing.xs },
  rival: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, borderRadius: radius.md, padding: spacing.sm },
  calendar: { width: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  flex: { flex: 1 },
});
