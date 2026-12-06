import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Check, KeyRound } from '@/components/icons';

import { post } from '@/api/client';
import { getUserMessage } from '@/api/errors';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';

export default function ForgotPasswordScreen(): React.JSX.Element {
  const router = useRouter();
  const { t } = useI18n();
  const [login, setLogin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    setError('');
    if (!login.trim()) return setError(t('auth.emailOrPhoneRequired'));
    setLoading(true);
    try {
      await post('/forgot-password', { login: login.trim() }, { auth: false });
      setSent(true);
    } catch (e: unknown) {
      setError(getUserMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell icon={Check} title={t('auth.sentTitle')} subtitle={t('auth.sentDesc')}>
        <Button title={t('auth.toSignIn')} fullWidth onPress={() => router.replace('/(auth)')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell icon={KeyRound} title={t('auth.forgotPassword')} subtitle={t('auth.forgotDesc')}>
      <Input
        label={t('auth.emailOrPhone')}
        value={login}
        onChangeText={(v) => {
          setLogin(v);
          setError('');
        }}
        autoCapitalize="none"
        autoCorrect={false}
        error={error}
      />
      <Button title={t('auth.sendResetLink')} onPress={() => void handleSubmit()} loading={loading} fullWidth />
      <TextLink title={t('auth.toSignIn')} onPress={() => router.replace('/(auth)')} />
    </AuthShell>
  );
}
