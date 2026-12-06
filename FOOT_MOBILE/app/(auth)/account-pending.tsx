import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Clock } from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';

export default function AccountPendingScreen(): React.JSX.Element {
  const router = useRouter();
  const { logout, refreshUser, role } = useAuth();
  const { t } = useI18n();

  useEffect(() => {
    if (role === 'manager') router.replace('/(manager)');
  }, [role, router]);

  // Right after registering there is no session yet, so the way out is sign-in.
  return (
    <AuthShell icon={Clock} title={t('auth.pendingTitle')} subtitle={t('auth.pendingDescription')}>
      {role ? (
        <>
          <Button title={t('auth.refreshStatus')} onPress={() => void refreshUser()} fullWidth />
          <Button title={t('auth.logout')} onPress={() => void logout().then(() => router.replace('/(auth)'))} variant="outline" fullWidth />
        </>
      ) : (
        <>
          <Button title={t('auth.toSignIn')} onPress={() => router.replace('/(auth)')} fullWidth />
          <Button title={t('auth.guest')} onPress={() => router.replace('/(public)')} variant="outline" fullWidth />
        </>
      )}
    </AuthShell>
  );
}
