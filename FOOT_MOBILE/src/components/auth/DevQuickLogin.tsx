import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { type Role, roleLabel } from '@/auth/roles';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing } from '@/theme/spacing';

// Seeded local test accounts (backend/database/seeders). Their password stays in .env, never in the code.
const ACCOUNTS: [Role, string][] = [
  ['admin', 'admin@footmanager.com'],
  ['committee', 'committee@footmanager.com'],
  ['manager', 'manager@footmanager.com'],
  ['terrain_owner', 'terrain@footmanager.com'],
  ['player', 'player@footmanager.com'],
];

/** While this is on, the app opens on the role list and the login form is hidden. */
export const devLoginEnabled = __DEV__ && !!process.env.EXPO_PUBLIC_DEV_PASSWORD;

/** One tap signs in as a role, for building the app. Absent from release builds and without the .env password. */
export function DevQuickLogin({ onError }: { onError: (message: string) => void }): React.JSX.Element | null {
  const { login, getLoginErrorMessage } = useAuth();
  const { locale } = useI18n();
  const [busy, setBusy] = useState<Role | null>(null);
  const password = process.env.EXPO_PUBLIC_DEV_PASSWORD ?? '';

  if (!devLoginEnabled) return null;

  const enter = async (role: Role, account: string) => {
    setBusy(role);
    onError('');
    try {
      await login(account, password);
    } catch (e: unknown) {
      onError(getLoginErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.list}>
      {ACCOUNTS.map(([role, account]) => (
        <Button
          key={role}
          title={roleLabel(role, locale)}
          variant="outline"
          loading={busy === role}
          disabled={busy !== null}
          onPress={() => void enter(role, account)}
          fullWidth
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
});
