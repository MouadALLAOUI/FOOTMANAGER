import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { MapPin } from '@/components/icons';

import {
  type OwnerTerrain,
  type TerrainType,
  useOwnerTerrains,
} from '@/api/ownerTerrains';
import { List } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { TileCard } from '@/components/ui/TileCard';
import { useI18n } from '@/i18n/I18nProvider';
import { ThemedArt } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/spacing';
import { tr } from '@/i18n/tr';

function money(value: string | number | null | undefined): string {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? String(Math.round(n * 100) / 100) : '-';
}

function FieldCard({ terrain }: { terrain: OwnerTerrain }): React.JSX.Element {
  const { t } = useI18n();
  const router = useRouter();
  const { colors } = useTheme();
  const isAvailable = !!terrain.is_open && terrain.is_available !== false;

  const typeKey = (terrain.type as TerrainType) ?? 'salle';

  return (
    <TileCard
      onPress={() => router.push({ pathname: '/(terrain)/fields/[id]', params: { id: String(terrain.id) } })}
      image={terrain.cover_image_url}
      placeholder={<ThemedArt scene="noPhotoPitch" width="100%" height="100%" />}
      title={terrain.name ?? t('field.unnamed', 'Field')}
      tag={{
        label: isAvailable ? t('fields.open', 'Open') : t('fields.closed', 'Closed'),
        color: isAvailable ? colors.primary : colors.bgMuted,
        ink: isAvailable ? colors.textOnPrimary : colors.danger,
      }}
      lines={[
        `${t(`field.type.${typeKey}`, typeKey)} - ${terrain.player_format ?? '-'}`,
        terrain.city,
        tr('{0} {1} {2}', [money(terrain.price_per_hour || terrain.price_per_team), t('terrain.mad', 'د.م'), t('terrain.priceHour', 'في الساعة')]),
      ]}
    />
  );
}

export default function FieldsListScreen(): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { data, isLoading, isError, error, refetch, isFetching } = useOwnerTerrains();
  const terrains = data?.terrains ?? [];

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return (
    <Screen padded={false}>
      <List
        data={terrains as OwnerTerrain[]}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <FieldCard terrain={item} />}
        loading={isLoading}
        error={isError ? error : undefined}
        errorFallback={t('fields.loadFailed', 'Could not load fields')}
        onRetry={handleRefresh}
        onRefresh={handleRefresh}
        refreshing={isFetching}
        emptyIcon={<MapPin size={36} color={colors.textMuted} />}
        emptyTitle={t('fields.empty', 'No fields')}
        emptyDescription={t('fields.emptyDesc', 'Create a field to manage bookings and operations here.')}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.sm }}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
      />
    </Screen>
  );
}
