import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from '@/components/icons';

import { getUserMessage, getValidationErrors, isValidationError } from '@/api/errors';
import { useAuth, type RegisterRole } from '@/auth/AuthProvider';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { cleanPhoneNumber, formatPhoneDisplay } from '@/utils';

const ROLE_KEYS: Record<string, string> = {
  player: 'Player',
  manager: 'Manager',
  terrain_owner: 'Terrain',
  committee: 'Committee',
};

export default function RegisterScreen(): React.JSX.Element {
  const { register } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const { role = '' } = useLocalSearchParams<{ role?: string }>();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [globalError, setGlobalError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!ROLE_KEYS[role]) return <Redirect href="/(auth)/account-type" />;

  const handleSubmit = async () => {
    setGlobalError('');
    const cleaned = cleanPhoneNumber(phone);
    const found: Record<string, string[]> = {};
    if (!name.trim()) found.name = [t('auth.nameRequired')];
    if (!cleaned) found.phone = [t('auth.phoneRequired')];
    else if (!/^\+?\d{9,15}$/.test(cleaned)) found.phone = [t('auth.phoneInvalid')];
    // The server rejects anything shorter than 8.
    if (password.length < 8) found.password = [t('auth.passwordMinLength')];
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await register({ name: name.trim(), phone: cleaned, password, role: role as RegisterRole });
      if (role === 'manager') return router.replace('/(auth)/account-pending');
      if (role === 'terrain_owner') persistentStorage.setJson('owner.pendingUser', { name: name.trim(), phone: cleaned });
      setDone(true);
    } catch (e: unknown) {
      const fieldErrors = isValidationError(e) ? getValidationErrors(e) : null;
      if (fieldErrors) setErrors(fieldErrors);
      setGlobalError(Object.values(fieldErrors ?? {})[0]?.[0] ?? getUserMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell icon={Check} title={t('auth.successTitle')} subtitle={t('auth.successPending')}>
        {role === 'terrain_owner' ? (
          <Button
            title={t('auth.setupPitch')}
            fullWidth
            onPress={() => router.push('/(auth)/stadium-setup')}
          />
        ) : null}
        <Button
          title={t('auth.toSignIn')}
          variant={role === 'terrain_owner' ? 'outline' : 'primary'}
          fullWidth
          onPress={() => router.replace('/(auth)')}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('auth.createTitle')} subtitle={t(`auth.role${ROLE_KEYS[role]}Title`)} error={globalError}>
      <Input
        label={t('auth.fullName')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="name"
        error={errors.name?.[0]}
      />
      <Input
        label={t('auth.phone')}
        value={phone}
        onChangeText={(v) => setPhone(formatPhoneDisplay(v))}
        keyboardType="phone-pad"
        placeholder="06 12 34 56 78"
        autoComplete="tel"
        error={errors.phone?.[0]}
      />
      <Input
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        hint={t('auth.passwordMinHint')}
        error={errors.password?.[0]}
      />
      <Button title={t('auth.createAccount')} onPress={() => void handleSubmit()} loading={loading} fullWidth />
      <TextLink title={t('auth.alreadyHaveAccount')} onPress={() => router.replace('/(auth)')} />
    </AuthShell>
  );
}
