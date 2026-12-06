import { useRouter } from 'expo-router';
import { CircleX } from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';

export default function AccountRejectedScreen(): React.JSX.Element {
  const router = useRouter();
  const { logout } = useAuth();
  const { t } = useI18n();

  return (
    <AuthShell icon={CircleX} tone="danger" title={t('auth.rejectedTitle')} subtitle={t('auth.rejectedDescription')}>
      <Button title={t('auth.logout')} onPress={() => void logout().then(() => router.replace('/(auth)'))} fullWidth />
    </AuthShell>
  );
}
