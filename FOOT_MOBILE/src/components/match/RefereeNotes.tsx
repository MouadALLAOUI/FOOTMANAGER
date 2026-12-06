import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { matchApi, type MatchDetail, REFEREE_ROLES, type RefereeRole, useReferees } from '@/api/committeeMatch';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

export function RefereeNotes({ ids, detail }: { ids: { id: string; fixtureId: string }; detail: MatchDetail }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { run, busy } = useRun();
  const referees = useReferees();
  const match = detail.match;
  const [assigned, setAssigned] = useState<Partial<Record<RefereeRole, number>>>(() =>
    Object.fromEntries((match?.referees ?? []).map((r) => [r.role, r.referee_id])),
  );
  const [notes, setNotes] = useState(match?.notes ?? '');
  const [picking, setPicking] = useState<RefereeRole | null>(null);
  const [newName, setNewName] = useState('');
  const [phone, setPhone] = useState('');

  const list = referees.data?.data ?? [];
  const nameOf = (id?: number) => list.find((r) => r.id === id)?.name ?? match?.referees?.find((r) => r.referee_id === id)?.name;

  const pick = (id?: number) => {
    setAssigned((current) => ({ ...current, [picking!]: id }));
    setPicking(null);
  };

  const create = () =>
    run(
      () => matchApi.addReferee({ name: newName.trim(), phone: phone.trim() || null }),
      (res) => {
        setNewName('');
        setPhone('');
        pick((res as { data: { id: number } }).data.id);
      },
    );

  const save = () =>
    run(() =>
      matchApi.update(ids.id, ids.fixtureId, {
        // status must be repeated, or the server marks the match finished
        status: match?.status ?? 'scheduled',
        notes: notes.trim() || null,
        referees: REFEREE_ROLES.filter((role) => assigned[role]).map((role) => ({ role, referee_id: assigned[role] })),
        // the server clears the player of the match when this is left out
        player_of_the_match: match?.player_of_the_match?.player_id,
        force: match?.status === 'finished' || undefined,
      }),
    );

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface }]}>
      <AppText variant="h3">{t('committee.live.referees')}</AppText>
      {referees.isLoading ? (
        <Loading variant="inline" />
      ) : referees.error ? (
        <ErrorState error={referees.error} onRetry={() => void referees.refetch()} />
      ) : (
        REFEREE_ROLES.map((role) => (
          <Pressable
            key={role}
            accessibilityRole="button"
            onPress={() => setPicking(role)}
            style={[styles.line, { borderColor: colors.border }]}
          >
            <AppText variant="caption" muted style={styles.flex}>
              {t(`committee.live.role.${role}`)}
            </AppText>
            <AppText variant="bodyBold">{nameOf(assigned[role]) ?? t('committee.live.noReferee')}</AppText>
          </Pressable>
        ))
      )}

      <AppText variant="h3">{t('committee.live.notes')}</AppText>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={2000}
        accessibilityLabel={t('committee.live.notes')}
        style={[styles.notes, { borderColor: colors.border, color: colors.text }]}
      />
      <Button title={t('committee.live.save')} loading={busy} onPress={save} fullWidth />

      <Modal visible={!!picking} onClose={() => setPicking(null)} title={picking ? t(`committee.live.role.${picking}`) : ''} style={styles.modal}>
        <ScrollView contentContainerStyle={styles.block} keyboardShouldPersistTaps="handled">
          <Button title={t('committee.live.noReferee')} variant="ghost" onPress={() => pick(undefined)} fullWidth />
          {list.map((referee) => (
            <Button key={referee.id} title={referee.name} variant="outline" onPress={() => pick(referee.id)} fullWidth />
          ))}
          <AppText variant="captionBold">{t('committee.live.newReferee')}</AppText>
          <Input value={newName} onChangeText={setNewName} placeholder={t('committee.live.refereeName')} maxLength={120} />
          <Input value={phone} onChangeText={setPhone} placeholder={t('committee.live.refereePhone')} keyboardType="phone-pad" maxLength={20} />
          <Button title={t('committee.squad.add')} disabled={!newName.trim()} loading={busy} onPress={create} fullWidth />
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  block: { gap: spacing.sm },
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, gap: spacing.sm },
  notes: { minHeight: 110, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, textAlignVertical: 'top', textAlign: 'right', fontFamily: fontFamily.semibold, fontSize: 15 },
  modal: { maxHeight: '90%' },
});
