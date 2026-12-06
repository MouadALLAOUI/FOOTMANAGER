import { useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, View } from 'react-native';

import {
  committeeApi,
  type CommitteeTournamentDetail,
  useTournamentRegistrations,
  useTournamentTeams,
} from '@/api/committeeTournaments';
import { buzz } from '@/components/match/Alive';
import { Crest, TeamBadge } from '@/components/tournament/Crest';
import { Panel } from '@/components/tournament/Panel';
import { TeamMenu } from '@/components/tournament/TeamMenu';
import { TeamSheet } from '@/components/tournament/TeamSheet';
import { useGroupColor } from '@/components/tournament/useGroupColor';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { getWebUrl } from '@/config/env';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

function ShareLink({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const origin = getWebUrl();
  const link = origin ? `${origin}/tournaments/${tournament.slug || tournament.id}/join` : '';
  const open = tournament.status === 'open_for_registration';

  if (!link) {
    return (
      <AppText variant="caption" muted align="center">
        {t('committee.link.notConfigured')}
      </AppText>
    );
  }
  return (
    <View style={styles.tight}>
      <Button
        title={t('committee.link.share')}
        variant="outline"
        disabled={!open}
        onPress={() => void Share.share({ message: `${tournament.name}\n${link}` }).catch(() => {})}
        fullWidth
      />
      {/* selectable so it can be copied where the share sheet is unavailable (web) */}
      <AppText variant="caption" muted align="center" selectable style={styles.link}>
        {open ? link : t('committee.link.closed')}
      </AppText>
    </View>
  );
}

export function TeamsTab({ tournament }: { tournament: CommitteeTournamentDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { run, busy } = useRun();
  const registrations = useTournamentRegistrations(tournament.id);
  const teamsQuery = useTournamentTeams(tournament.id);
  const colorOf = useGroupColor(tournament);
  const [names, setNames] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  const editable = !!tournament.settings_editable;
  const pending = (registrations.data?.data ?? []).filter((r) => r.status === 'pending');
  const teams = teamsQuery.data?.data ?? [];
  const room = (tournament.teams_count ?? 0) - teams.length;
  const newNames = names.split(/[,،]/).map((n) => n.trim()).filter(Boolean);

  const approve = (teamId: number) =>
    run(
      () => committeeApi.approve(tournament.id, teamId),
      (data) => setWhatsapp((data as { whatsapp_url?: string | null }).whatsapp_url ?? null),
    );

  if (teamsQuery.isLoading) return <Loading variant="inline" />;
  if (teamsQuery.error) return <ErrorState error={teamsQuery.error} onRetry={() => void teamsQuery.refetch()} />;

  return (
    <>
      {registrations.error ? (
        <ErrorState error={registrations.error} onRetry={() => void registrations.refetch()} />
      ) : null}

      {pending.length > 0 ? (
        <Panel title={`${t('committee.teams.requests')} (${pending.length})`}>
          {pending.map((item) => (
            <View key={item.team?.id} style={[styles.request, { borderColor: colors.border }]}>
              <View style={styles.requester}>
                <TeamBadge team={item.team} size={44} />
              </View>
              <View style={styles.flex}>
                <AppText variant="caption" muted>
                  {[item.team?.city, item.team?.manager_name, item.team?.manager_phone].filter(Boolean).join(' - ')}
                </AppText>
              </View>
              <Button title={t('committee.teams.approve')} size="sm" variant="secondary" disabled={busy || !item.team} onPress={() => approve(item.team!.id)} />
              <Button
                title={t('committee.teams.reject')}
                size="sm"
                variant="ghost"
                disabled={busy || !item.team}
                onPress={() => run(() => committeeApi.reject(tournament.id, item.team!.id))}
              />
            </View>
          ))}
        </Panel>
      ) : null}

      <Panel title={`${t('committee.teams.title')} (${teams.length}/${tournament.teams_count ?? '-'})`}>
        {teams.length === 0 ? (
          <AppText variant="caption" muted>
            {t('committee.teams.empty')}
          </AppText>
        ) : (
          <View style={styles.grid}>
            {teams.map((item) => {
              const color = colorOf(item.group?.id);
              const unpaid = tournament.requires_registration_fee && item.payment_status !== 'completed';
              return (
                <Pressable
                  key={item.team?.id ?? item.id}
                  onPress={() => {
                    buzz();
                    setSelected(item.team?.id ?? null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={[item.team?.name, item.group?.name, unpaid ? t('committee.teams.unpaid') : null].filter(Boolean).join(' ')}
                  style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                >
                  <Crest team={item.team} size={64} />
                  <AppText variant="captionBold" align="center" numberOfLines={2}>
                    {item.team?.name ?? '-'}
                  </AppText>
                  {item.group?.name ? (
                    <View style={[styles.badge, { backgroundColor: color ?? colors.bgMuted }]}>
                      <AppText variant="captionBold" color={color ? colors.textOnDark : colors.textMuted} numberOfLines={1}>
                        {item.group.name}
                      </AppText>
                    </View>
                  ) : null}
                  {unpaid ? (
                    <AppText variant="caption" color={colors.amber}>
                      {t('committee.teams.unpaid')}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </Panel>

      {editable && room > 0 ? (
        <Panel>
          <Button title={t('committee.team.new')} variant="secondary" onPress={() => setAdding(true)} fullWidth />
          {bulk ? (
            <>
              <Input label={t('committee.teams.addLabel')} value={names} onChangeText={setNames} hint={t('committee.teams.addHint')} />
              <Button
                title={t('committee.teams.add')}
                variant="outline"
                disabled={newNames.length === 0}
                loading={busy}
                onPress={() => run(() => committeeApi.addTeams(tournament.id, newNames), () => setNames(''))}
                fullWidth
              />
            </>
          ) : (
            <Button title={t('committee.team.bulk')} variant="ghost" onPress={() => setBulk(true)} />
          )}
        </Panel>
      ) : null}

      <ShareLink tournament={tournament} />

      <TeamMenu tournament={tournament} teamId={selected} onClose={() => setSelected(null)} />

      <TeamSheet visible={adding} tournamentId={tournament.id} team={null} existing={teams} onClose={() => setAdding(false)} />

      <ConfirmationDialog
        visible={!!whatsapp}
        title={t('committee.whatsapp.title')}
        description={t('committee.whatsapp.desc')}
        confirmLabel={t('committee.whatsapp.open')}
        cancelLabel={t('committee.whatsapp.later')}
        onConfirm={() => {
          if (whatsapp) void Linking.openURL(whatsapp);
          setWhatsapp(null);
        }}
        onCancel={() => setWhatsapp(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  tight: { gap: spacing.xs },
  request: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm },
  flex: { flex: 1 },
  requester: { width: 80 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  // three per row from 360dp up
  tile: { width: '31%', alignItems: 'center', gap: spacing.xs, borderRadius: radius.lg, padding: spacing.xs },
  pressed: { transform: [{ scale: 0.96 }] },
  letter: { alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: radius.full, paddingHorizontal: spacing.sm, maxWidth: '100%' },
  shrink: { flexShrink: 1 },
  menu: { padding: spacing.md, gap: spacing.sm },
  menuHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  link: { writingDirection: 'ltr' },
});
