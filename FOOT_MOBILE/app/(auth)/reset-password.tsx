import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, KeyRound, Link2Off, LoaderCircle } from '@/components/icons';

import { post } from '@/api/client';
import { getUserMessage } from '@/api/errors';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';

export default function ResetPasswordScreen(): React.JSX.Element {
  const router = useRouter();
  const { t } = useI18n();
  const { token, email } = useLocalSearchParams<{ token?: string; email?: string }>();

  const [checked, setChecked] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token || !email) return;
    post<{ valid?: boolean }>('/forgot-password/validate-token', { token, login: decodeURIComponent(email) }, { auth: false })
      .then((res) => setChecked(Boolean(res.valid)))
      .catch(() => setChecked(false));
  }, [token, email]);

  // A link without a token or email is invalid without asking the server.
  const valid = token && email ? checked : false;

  const handleSubmit = async () => {
    setError('');
    if (password.length < 8) return setError(t('auth.passwordMinLength'));
    if (password !== confirm) return setError(t('auth.passwordMismatch'));
    setLoading(true);
    try {
      await post(
        '/reset-password',
        { token, login: decodeURIComponent(email ?? ''), password, password_confirmation: confirm },
        { auth: false },
      );
      setDone(true);
    } catch (e: unknown) {
      setError(getUserMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell icon={Check} title={t('auth.resetPasswordSuccess')} subtitle={t('auth.resetPasswordSuccessDesc')}>
        <Button title={t('auth.toSignIn')} fullWidth onPress={() => router.replace('/(auth)')} />
      </AuthShell>
    );
  }

  if (valid === null) {
    return (
      <AuthShell icon={LoaderCircle} title={t('auth.validatingLink')}>
        {null}
      </AuthShell>
    );
  }

  if (!valid) {
    return (
      <AuthShell icon={Link2Off} tone="danger" title={t('auth.invalidLink')} subtitle={t('auth.invalidLinkDesc')}>
        <Button title={t('auth.requestNewLink')} fullWidth onPress={() => router.replace('/(auth)/forgot-password')} />
        <TextLink title={t('auth.toSignIn')} onPress={() => router.replace('/(auth)')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell icon={KeyRound} title={t('auth.resetPassword')} subtitle={t('auth.resetPasswordDesc')}>
      <Input
        label={t('auth.newPassword')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        hint={t('auth.passwordMinHint')}
      />
      <Input
        label={t('auth.confirmPassword')}
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        error={error}
      />
      <Button title={t('auth.savePassword')} onPress={() => void handleSubmit()} loading={loading} fullWidth />
    </AuthShell>
  );
}
