import { Tabs } from 'expo-router';
import { Home, Trophy, User } from '@/components/icons';

import { useI18n } from '@/i18n/I18nProvider';
import { baseTabScreenOptions, tabIcon } from '@/navigation/tabOptions';
import { useTheme } from '@/theme/ThemeProvider';

export default function CommitteeLayout(): React.JSX.Element {
  const { t } = useI18n();
  const { colors, isDark } = useTheme();

  return (
    <Tabs screenOptions={baseTabScreenOptions(colors, isDark ? colors.primary : colors.charcoal)}>
      <Tabs.Screen
        name="index"
        options={{ title: t('nav.home', 'الرئيسية'), tabBarIcon: tabIcon(Home, colors.primary, true) }}
      />
      <Tabs.Screen
        name="tournaments"
        options={{ title: t('nav.tournaments', 'البطولات'), tabBarIcon: tabIcon(Trophy, colors.primary) }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: t('nav.profile', 'حسابي'), tabBarIcon: tabIcon(User, colors.primary) }}
      />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}
