import { useCommitteeAction } from '@/api/committeeTournaments';
import { getApiErrorMessage } from '@/api/errors';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';

/** Run one committee write: refresh committee data, then say what happened (server message on failure). */
export function useRun() {
  const action = useCommitteeAction();
  const toast = useToast();
  const { t } = useI18n();
  const run = (call: () => Promise<unknown>, done?: (data: unknown) => void) =>
    action.mutate(call, {
      onSuccess: (data) => {
        toast.show(t('committee.done'), 'success');
        done?.(data);
      },
      onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
    });
  return { run, busy: action.isPending };
}
