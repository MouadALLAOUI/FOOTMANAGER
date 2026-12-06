import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { DevQuickLogin, devLoginEnabled } from '@/components/auth/DevQuickLogin';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { cleanPhoneNumber, formatPhoneDisplay } from '@/utils';

const REMEMBERED = 'auth.rememberedPhone';

export default function LoginScreen(): React.JSX.Element {
  const { login, getLoginErrorMessage } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();

  const [identifier, setIdentifier] = useState(() => formatPhoneDisplay(persistentStorage.getString(REMEMBERED) ?? ''));
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    const isEmail = identifier.includes('@');
    const value = isEmail ? identifier.trim() : cleanPhoneNumber(identifier);
    if (!value) return setError(t('auth.emailOrPhoneRequired'));
    if (!password) return setError(t('auth.passwordRequired'));

    setLoading(true);
    try {
      // AuthGuard redirects to the signed-in user's own home; the role is not known here yet.
      await login(value, password);
      if (remember && !isEmail) persistentStorage.setString(REMEMBERED, value);
      else persistentStorage.remove(REMEMBERED);
    } catch (e: unknown) {
      setError(getLoginErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // shortcut: the login form is hidden while building; it returns when EXPO_PUBLIC_DEV_PASSWORD is unset
  if (devLoginEnabled) {
    return (
      <AuthShell title={t('auth.chooseRole')} error={error}>
        <DevQuickLogin onError={setError} />
        <TextLink title={t('auth.guest')} onPress={() => router.replace('/(public)')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('auth.loginTitle')} subtitle={t('auth.enterCredentials')} error={error}>
      <Input
        label={t('auth.emailOrPhone')}
        value={identifier}
        onChangeText={(v) => setIdentifier(/^\d*$/.test(v.replace(/\s+/g, '')) ? formatPhoneDisplay(v) : v)}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
      />
      <Input
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={() => void handleSubmit()}
      />

      <View style={styles.options}>
        <Pressable
          onPress={() => setRemember((v) => !v)}
          style={styles.remember}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
        >
          <View style={[styles.box, { borderColor: colors.border }, remember && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            {remember ? <Check size={14} color={colors.textOnPrimary} strokeWidth={3} /> : null}
          </View>
          <Text style={[styles.rememberText, { color: colors.text }]}>{t('auth.rememberMe')}</Text>
        </Pressable>
        <TextLink title={t('auth.forgotPassword')} onPress={() => router.push('/(auth)/forgot-password')} />
      </View>

      <Button title={t('auth.loginTitle')} onPress={() => void handleSubmit()} loading={loading} fullWidth />
      <Button title={t('auth.createAccount')} onPress={() => router.push('/(auth)/account-type')} variant="outline" fullWidth />
      <TextLink title={t('auth.guest')} onPress={() => router.replace('/(public)')} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  rememberText: { fontSize: 14, fontFamily: fontFamily.semibold },
});
