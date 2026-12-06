import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n/I18nProvider';
import { tr } from '@/i18n/tr';

export default function MatchDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();

  return (
    <Screen padded={false}>
            <EmptyState
        icon="football.matches"
        description={tr('{0}: {1}', [t('common.matchId', 'مباراة رقم'), id])}
      />
    </Screen>
  );
}
