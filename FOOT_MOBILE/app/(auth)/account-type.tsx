import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, MapPin, Trophy, User, Users, type LucideIcon } from '@/components/icons';

import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n/I18nProvider';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

// The four roles that can register themselves (matches SELF_REGISTRABLE_ROLES in src/auth/roles.ts).
const ROLES: { id: string; key: string; Icon: LucideIcon }[] = [
  { id: 'player', key: 'Player', Icon: User },
  { id: 'manager', key: 'Manager', Icon: Users },
  { id: 'terrain_owner', key: 'Terrain', Icon: MapPin },
  { id: 'committee', key: 'Committee', Icon: Trophy },
];

export default function AccountTypeScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  // Clear stale registration data so it never leaks into a new sign-up.
  useEffect(() => {
    persistentStorage.remove('owner.pendingStadium');
    persistentStorage.remove('owner.manualBookings');
    persistentStorage.remove('owner.pendingUser');
  }, []);

  return (
    <AuthShell title={t('auth.chooseTitle')} subtitle={t('auth.chooseSubtitle')}>
      {ROLES.map(({ id, key, Icon }) => (
        <Pressable
          key={id}
          onPress={() => router.push({ pathname: '/(auth)/register', params: { role: id } } as never)}
          accessibilityRole="button"
          accessibilityLabel={t(`auth.role${key}Title`)}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.surface, borderColor: pressed ? colors.text : colors.border },
          ]}
        >
          <View style={[styles.icon, { backgroundColor: colors.primaryMuted }]}>
            <Icon size={24} color={colors.text} />
          </View>
          <View style={styles.texts}>
            <Text style={[styles.title, { color: colors.text }]}>{t(`auth.role${key}Title`)}</Text>
            <Text style={[styles.desc, { color: colors.textMuted }]}>{t(`auth.role${key}Desc`)}</Text>
          </View>
          <Chevron size={20} color={colors.textMuted} />
        </Pressable>
      ))}

      <TextLink title={t('auth.alreadyHaveAccount')} onPress={() => router.replace('/(auth)')} />
      <TextLink title={t('auth.guest')} onPress={() => router.replace('/(public)')} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 76 },
  icon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontFamily: fontFamily.extrabold },
  desc: { fontSize: 12, lineHeight: 18, fontFamily: fontFamily.regular },
});
