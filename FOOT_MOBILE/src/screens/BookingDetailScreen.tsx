import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n/I18nProvider';

export default function BookingDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();

  return (
    <Screen padded={false}>
            <EmptyState
        icon="pitch.calendar"
        description={`${t('common.bookingId', 'حجز رقم')}: ${id}`}
      />
    </Screen>
  );
}
