import { StyleSheet, View } from 'react-native';

import type { CommitteeStandings } from '@/api/committeeTournaments';
import { TeamBadge } from '@/components/tournament/Crest';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/spacing';

type TFunc = (key: string, fallback?: string) => string;

export function StandingsTable({
  standings,
  t,
  colorOf,
}: {
  standings: CommitteeStandings | undefined;
  t: TFunc;
  colorOf?: (groupId?: number | null) => string | undefined;
}): React.JSX.Element {
  const { colors } = useTheme();
  const groups = standings?.groups ?? [];

  if (groups.length === 0) {
    return (
      <AppText variant="caption" muted align="center">
        {t('tournaments.standings.empty', 'No standings available yet.')}
      </AppText>
    );
  }

  return (
    <View style={styles.standingsWrap}>
      {groups.map((group, gi) => (
        <View key={gi} style={styles.standingsGroup}>
          <AppText
            variant="bodyBold"
            style={styles.groupTitle}
            color={colorOf?.(group.rows[0]?.group_id)}
          >
            {group.name || t('tournaments.standings.unassigned', 'Unassigned')}
          </AppText>
          <View style={[styles.standingsTable, { borderColor: colors.border }]}>
            <View style={[styles.standingsHeader, { backgroundColor: colors.bgMuted }]}>
              <AppText variant="captionBold" style={styles.colTeam}>{t('tournaments.standings.team', 'Team')}</AppText>
              <AppText variant="captionBold" style={styles.colNum}>{t('tournaments.standings.p', 'P')}</AppText>
              <AppText variant="captionBold" style={styles.colNum}>{t('tournaments.standings.w', 'W')}</AppText>
              <AppText variant="captionBold" style={styles.colNum}>{t('tournaments.standings.d', 'D')}</AppText>
              <AppText variant="captionBold" style={styles.colNum}>{t('tournaments.standings.l', 'L')}</AppText>
              <AppText variant="captionBold" style={styles.colPts}>{t('tournaments.standings.pts', 'Pts')}</AppText>
            </View>
            {group.rows.map((row) => (
              <View key={row.team_id} style={styles.standingsRow}>
                <View style={styles.colTeam}>
                  <TeamBadge team={row.team} size={36} fallback={`#${row.team_id}`} />
                </View>
                <AppText variant="body" style={styles.colNum}>{row.played}</AppText>
                <AppText variant="body" style={styles.colNum}>{row.wins}</AppText>
                <AppText variant="body" style={styles.colNum}>{row.draws}</AppText>
                <AppText variant="body" style={styles.colNum}>{row.losses}</AppText>
                <AppText variant="bodyBold" style={styles.colPts}>{row.points}</AppText>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  standingsWrap: { gap: spacing.lg },
  standingsGroup: { gap: spacing.sm },
  groupTitle: { marginStart: spacing.xs },
  standingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
  },
  standingsTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, overflow: 'hidden' },
  standingsHeader: { flexDirection: 'row', paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
  colTeam: { flex: 1 },
  colNum: { width: 26, textAlign: 'center' },
  colPts: { width: 36, textAlign: 'center' },
});
