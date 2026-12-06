import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useFavorites, type FavoriteItem, type FavoriteType } from '@/api/favorites';
import { FavoriteButton } from '@/components/favorites/FavoriteButton';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { tr } from '@/i18n/tr';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

const TABS: { type: FavoriteType | undefined; label: string }[] = [
  { type: undefined, label: 'الكل' },
  { type: 'stadium', label: 'الملاعب' },
  { type: 'team', label: 'الفرق' },
  { type: 'player', label: 'اللاعبون' },
];

function pathFor(item: FavoriteItem): string | null {
  const f = item.favoritable;
  if (!f) return null;
  if (f.type === 'stadium') return `/(public)/stadiums/${f.id}`;
  return null;
}

export default function PlayerFavoritesScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const router = useRouter();
  const [type, setType] = useState<FavoriteType | undefined>(undefined);
  const { data, isLoading, error, refetch } = useFavorites(type);
  const items = (data?.data ?? []).filter((i) => i.favoritable);

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const active = tab.type === type;
          return (
            <Pressable
              key={tab.label}
              onPress={() => setType(tab.type)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tab, { backgroundColor: active ? colors.primary : 'transparent', borderColor: active ? colors.primary : colors.border }]}
            >
              <AppText variant="caption" color={active ? colors.textOnPrimary : colors.textMuted}>{tr(tab.label)}</AppText>
            </Pressable>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {isLoading ? (
          <>
            <Skeleton height={64} />
            <Skeleton height={64} />
          </>
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : items.length === 0 ? (
          <EmptyState icon="pitch.calendar" title={tr('لا يوجد مفضلون هنا')} />
        ) : (
          items.map((item) => {
            const f = item.favoritable!;
            const path = pathFor(item);
            return (
              <Card key={item.id}>
                <View style={styles.row}>
                  <Pressable style={styles.grow} disabled={!path} onPress={() => path && router.push(path as never)} accessibilityRole="button">
                    <AppText variant="h3">{f.name ?? '—'}</AppText>
                    {f.city ? <AppText variant="caption" muted>{f.city}</AppText> : null}
                  </Pressable>
                  <FavoriteButton type={f.type as FavoriteType} id={f.id} />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, padding: spacing.lg, paddingBottom: spacing.sm },
  tab: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill ?? 999, borderWidth: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1 },
});
