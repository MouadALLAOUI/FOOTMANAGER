import { Tabs } from 'expo-router';
import { Home, Users, CheckCircle, User } from '@/components/icons';

import { useI18n } from '@/i18n/I18nProvider';
import { baseTabScreenOptions, tabIcon } from '@/navigation/tabOptions';
import { useTheme } from '@/theme/ThemeProvider';

export default function AdminLayout(): React.JSX.Element {
  const { t } = useI18n();
  const { colors, isDark } = useTheme();

  return (
    <Tabs screenOptions={baseTabScreenOptions(colors, isDark ? colors.primary : colors.charcoal)}>
      <Tabs.Screen
        name="index"
        options={{ title: t('nav.home', 'الرئيسية'), tabBarIcon: tabIcon(Home, colors.primary, true) }}
      />
      <Tabs.Screen
        name="approvals"
        options={{ title: t('nav.approvals', 'الطلبات'), tabBarIcon: tabIcon(CheckCircle, colors.primary) }}
      />
      <Tabs.Screen
        name="users"
        options={{ title: t('nav.users', 'المستخدمين'), tabBarIcon: tabIcon(Users, colors.primary) }}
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
