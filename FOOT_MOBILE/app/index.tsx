import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { homeForRole } from '@/auth/homeForRole';
import { devLoginEnabled } from '@/components/auth/DevQuickLogin';
import { Wordmark } from '@/components/ui/Wordmark';
import { isOnboardingSeen } from '@/services/onboarding';
import { useTheme } from '@/theme/ThemeProvider';

// Splash: shown while the saved session is read. The logo slot is the placeholder until the official asset is approved.
function Splash(): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.splash, { backgroundColor: colors.bg }]}>
      <Wordmark size={40} />
      <ActivityIndicator color={colors.primary} style={styles.loader} />
    </View>
  );
}

export default function Index(): React.JSX.Element | null {
  const { sessionState, role, isLoading } = useAuth();

  // While checking SecureStore credentials, show the splash instead of redirecting
  if (isLoading || sessionState === 'restoring') {
    return <Splash />;
  }

  if (sessionState === 'pending') {
    return <Redirect href="/(auth)/account-pending" />;
  }
  if (sessionState === 'blocked') {
    return <Redirect href="/(auth)/account-blocked" />;
  }
  if (sessionState === 'rejected') {
    return <Redirect href="/(auth)/account-rejected" />;
  }

  // If authenticated with a valid role, take to role dashboard
  if (sessionState === 'authenticated' && role) {
    return <Redirect href={homeForRole(role)} />;
  }

  if (devLoginEnabled) {
    return <Redirect href="/(auth)" />;
  }

  // First launch for a guest: show the intro slides once, then the landing page
  if (!isOnboardingSeen()) {
    return <Redirect href="/(public)/onboarding" />;
  }

  // Default for unauthenticated guests: the landing page
  return <Redirect href="/(public)" />;
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  loader: { marginTop: 8 },
});
