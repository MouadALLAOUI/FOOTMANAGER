import { Platform, Share } from 'react-native';

import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';

/** Opens the share sheet; a PC browser without one gets the text copied. */
export function useShareText(): (message: string) => Promise<void> {
  const { t } = useI18n();
  const toast = useToast();
  return async (message) => {
    try {
      if (Platform.OS === 'web' && !navigator.share) {
        await navigator.clipboard.writeText(message);
        toast.show(t('committee.schedule.copied'), 'success');
      } else await Share.share({ message });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.show(t('committee.failed'), 'error');
    }
  };
}
