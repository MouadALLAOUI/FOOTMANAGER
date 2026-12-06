import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { committeeApi, type CommitteeTournamentTeam } from '@/api/committeeTournaments';
import { X } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { TeamBadge } from '@/components/tournament/Crest';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { potDraw } from '@/utils/groups';

interface Props {
  tournamentId: number;
  teams: CommitteeTournamentTeam[];
  groupIds: number[];
  perGroup: number;
  onClose: () => void;
}

/**
 * Seeding, as in the big competitions: mark each team's level, then every group gets one of each.
 * The levels live only while this sheet is open; the server stores the groups, not the seeding.
 */
function Form({ tournamentId, teams, groupIds, perGroup, onClose }: Props): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { run, busy } = useRun();
  const [level, setLevel] = useState<Record<number, number>>({});
  const levels = Array.from({ length: Math.max(2, perGroup) }, (_, i) => i + 1);
  const ids = teams.flatMap((row) => (row.team?.id != null ? [row.team.id] : []));
  const count = (value: number) => ids.filter((id) => level[id] === value).length;
  const crowded = levels.some((value) => count(value) > groupIds.length);

  const draw = () => {
    // unmarked teams are drawn after the seeded ones
    const pots = [...levels.map((value) => ids.filter((id) => level[id] === value)), ids.filter((id) => !level[id])];
    run(() => committeeApi.saveDraw(tournamentId, potDraw(pots, groupIds, perGroup || ids.length)), onClose);
  };

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.charcoal }]}>
        <View style={styles.flex}>
          <AppText variant="h3" color={colors.textOnDark} accessibilityRole="header">
            {t('committee.draw.pots')}
          </AppText>
          <AppText variant="caption" color={colors.textOnDark}>
            {t('committee.draw.potsHint')}
          </AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close', 'إغلاق')} onPress={onClose} style={styles.close}>
          <X size={24} color={colors.textOnDark} />
        </Pressable>
      </View>

      <View style={styles.summary}>
        {levels.map((value) => (
          <View key={value} style={[styles.total, { backgroundColor: colors.bgMuted }]}>
            <AppText variant="captionBold" color={count(value) > groupIds.length ? colors.danger : colors.text}>
              {`${t('committee.draw.level')} ${value}: ${count(value)}/${groupIds.length}`}
            </AppText>
          </View>
        ))}
      </View>

      <ScrollView style={styles.shrink} contentContainerStyle={styles.list}>
        {teams.map((row) => {
          const id = row.team?.id;
          if (id == null) return null;
          return (
            <View key={id} style={[styles.team, { borderColor: colors.border }]}>
              <View style={styles.flex}>
                <TeamBadge team={row.team} size={40} />
              </View>
              {levels.map((value) => {
                const active = level[id] === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    aria-checked={active}
                    accessibilityLabel={`${row.team?.name}: ${t('committee.draw.level')} ${value}`}
                    onPress={() => {
                      buzz();
                      setLevel((now) => ({ ...now, [id]: active ? 0 : value }));
                    }}
                    style={[styles.level, { backgroundColor: active ? colors.primary : colors.bgMuted }]}
                  >
                    <AppText variant="bodyBold" color={active ? colors.textOnPrimary : colors.text}>
                      {value}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        {crowded ? (
          <AppText variant="caption" color={colors.danger} align="center">
            {t('committee.draw.crowded')}
          </AppText>
        ) : null}
        <Button title={t('committee.draw.potsRun')} disabled={crowded || !ids.some((id) => level[id])} loading={busy} onPress={draw} fullWidth />
      </View>
    </>
  );
}

export function PotDrawSheet({ visible, ...props }: Props & { visible: boolean }): React.JSX.Element {
  return (
    <Modal visible={visible} onClose={props.onClose} bottom>
      {visible ? <Form {...props} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, padding: spacing.sm },
  total: { borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  shrink: { flexShrink: 1 },
  list: { paddingHorizontal: spacing.sm },
  team: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 56, paddingVertical: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth },
  level: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.md, gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
