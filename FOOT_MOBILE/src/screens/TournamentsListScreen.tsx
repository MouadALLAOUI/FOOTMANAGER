import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { type TournamentStatus, useCommitteeTournaments } from '@/api/committeeTournaments';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { tournamentStatusLabel } from '@/components/tournament/TournamentStatusBadge';
import { TournamentTile } from '@/components/tournament/TournamentTile';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/spacing';

type FilterKey = 'all' | TournamentStatus;

const FILTERS: FilterKey[] = [
  'all',
  'open_for_registration',
  'registration_closed',
  'in_progress',
  'completed',
  'draft',
];

export default function TournamentsListScreen(): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>('all');

  const query = useCommitteeTournaments(filter === 'all' ? undefined : filter);
  const tournaments = query.data?.data ?? [];

  const filterLabel = (key: FilterKey): string =>
    key === 'all'
      ? t('tournaments.filter.all', 'All')
      : tournamentStatusLabel(t, key);

  return (
    <Screen padded={false}>
            <View style={styles.filterRow}>
        <View style={[styles.filterScroll, { borderColor: colors.border }]}>
          {FILTERS.map((key) => {
            const active = key === filter;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.bgMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <AppText variant="captionBold" style={{ color: active ? colors.textOnPrimary : colors.text }}>
                  {filterLabel(key)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.newRow}>
        <Button title={t('committee.form.new')} onPress={() => router.push('/(committee)/tournaments/new')} fullWidth />
      </View>

      <List
        data={tournaments}
        keyExtractor={(item) => String(item.id)}
        loading={query.isLoading}
        error={query.error}
        errorTitle={t('tournaments.loadFailedTitle', 'Could not load tournaments')}
        errorFallback={t('tournaments.loadFailed', 'Could not load tournaments')}
        onRetry={() => void query.refetch()}
        onRefresh={() => void query.refetch()}
        refreshing={query.isRefetching}
        emptyIcon="tournament.trophy"
        emptyTitle={t('tournaments.emptyTitle', 'No tournaments')}
        emptyDescription={t('tournaments.empty', 'No tournaments are available right now.')}
        contentContainerStyle={styles.listContent}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        renderItem={({ item }) => <TournamentTile item={item} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  filterScroll: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  newRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  listContent: { padding: spacing.md, paddingBottom: spacing['4xl'], gap: spacing.sm },
  columns: { gap: spacing.sm },
});
