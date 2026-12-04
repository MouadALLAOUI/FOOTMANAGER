import { useRouter } from 'expo-router';
import { Ban } from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';

export default function AccountBlockedScreen(): React.JSX.Element {
  const router = useRouter();
  const { logout } = useAuth();
  const { t } = useI18n();

  return (
    <AuthShell icon={Ban} tone="danger" title={t('auth.blockedTitle')} subtitle={t('auth.blockedDescription')}>
      <Button title={t('auth.logout')} onPress={() => void logout().then(() => router.replace('/(auth)'))} fullWidth />
    </AuthShell>
  );
}
