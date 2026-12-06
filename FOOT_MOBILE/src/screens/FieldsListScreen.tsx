import { useCallback } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin } from '@/components/icons';

import {
  type OwnerTerrain,
  type TerrainType,
  useOwnerTerrains,
} from '@/api/ownerTerrains';
import { type BadgeVariant } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { List } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/spacing';

function money(value: string | number | null | undefined): string {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? String(Math.round(n * 100) / 100) : '-';
}

function FieldCard({ terrain }: { terrain: OwnerTerrain }): React.JSX.Element {
  const { t } = useI18n();
  const router = useRouter();
  const isAvailable = !!terrain.is_open && terrain.is_available !== false;

  const typeKey = (terrain.type as TerrainType) ?? 'salle';
  const statusVariant: BadgeVariant = isAvailable ? 'success' : 'danger';

  return (
    <Card
      onPress={() => router.push({ pathname: '/(terrain)/fields/[id]', params: { id: String(terrain.id) } })}
      imageUri={terrain.cover_image_url ?? undefined}
      title={terrain.name ?? t('field.unnamed', 'Field')}
      statusLabel={isAvailable ? t('fields.open', 'Open') : t('fields.closed', 'Closed')}
      statusVariant={statusVariant}
      subtitle={`${t(`field.type.${typeKey}`, typeKey)} · ${terrain.player_format ?? '-'}`}
      metadata={[
        terrain.city,
        `${money(terrain.price_per_hour || terrain.price_per_team)} ${t('terrain.mad', 'د.م')} ${t('terrain.priceHour', 'في الساعة')}`,
      ].filter(Boolean).join(' · ')}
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
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      />
    </Screen>
  );
}
