import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthProvider';
import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { ICONS, type IconName } from '@/components/icons';

interface TabItem {
  key: string;
  label: string;
  icon: IconName;
  route: string;
}

interface AjiNqssroTabBarProps {
  mode?: 'public' | 'manager' | 'player' | 'terrain';
  activeTab?: string;
}

// Icon and label size are shared by every role, so the bar looks the same in each.
const ICON_SIZE = 22;
const LABEL_SIZE = 12;

function TabIcon({ name, color, size, active }: { name: IconName; color: string; size: number; active: boolean }): React.JSX.Element {
  const Glyph = ICONS[name];
  return <Glyph size={size} color={color} fill={active && name === 'nav.home' ? color : 'none'} />;
}

export function AjiNqssroTabBar({
  mode = 'public',
  activeTab,
}: AjiNqssroTabBarProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const { sessionState } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  const home = t('nav.home', 'الرئيسية');
  const stadiums = t('nav.stadiums', 'الملاعب');
  const challenges = t('nav.challenges', 'التحديات');
  const tournaments = t('nav.tournaments', 'البطولات');
  const profile = t('nav.profile', 'حسابي');
  const team = t('nav.team', 'الفريق');
  const matches = t('nav.matches', 'المباريات');
  const bookings = t('nav.bookings', 'الحجوزات');
  const fields = t('nav.fields', 'الملاعب');

  const publicTabs: TabItem[] = [
    { key: 'home', label: home, icon: 'nav.home', route: '/(public)' },
    { key: 'stadiums', label: stadiums, icon: 'nav.pitches', route: '/(public)/stadiums' },
    { key: 'challenges', label: challenges, icon: 'football.matches', route: '/(public)/challenges' },
    { key: 'tournaments', label: tournaments, icon: 'tournament.tournaments', route: '/(public)/tournaments' },
    { key: 'profile', label: profile, icon: 'nav.profile', route: '/(public)/profile' },
  ];

  const managerTabs: TabItem[] = [
    { key: 'home', label: home, icon: 'nav.home', route: '/(manager)' },
    { key: 'team', label: team, icon: 'team.team', route: '/(manager)/team' },
    { key: 'matches', label: matches, icon: 'football.matches', route: '/(manager)/matches' },
    { key: 'tournaments', label: tournaments, icon: 'tournament.tournaments', route: '/(public)/tournaments' },
    { key: 'profile', label: profile, icon: 'nav.profile', route: '/(manager)/profile' },
  ];

  const playerTabs: TabItem[] = [
    { key: 'home', label: home, icon: 'nav.home', route: '/(player)' },
    { key: 'matches', label: matches, icon: 'football.matches', route: '/(player)/matches' },
    { key: 'bookings', label: bookings, icon: 'nav.bookings', route: '/(player)/bookings' },
    { key: 'team', label: team, icon: 'team.team', route: '/(player)/team' },
    { key: 'profile', label: profile, icon: 'nav.profile', route: '/(player)/profile' },
  ];

  const terrainTabs: TabItem[] = [
    { key: 'home', label: home, icon: 'nav.home', route: '/(terrain)' },
    { key: 'bookings', label: bookings, icon: 'nav.bookings', route: '/(terrain)/bookings' },
    { key: 'fields', label: fields, icon: 'nav.pitches', route: '/(terrain)/fields' },
    { key: 'profile', label: profile, icon: 'nav.profile', route: '/(terrain)/profile' },
  ];

  const tabs =
    mode === 'manager'
      ? managerTabs
      : mode === 'player'
        ? playerTabs
        : mode === 'terrain'
          ? terrainTabs
          : publicTabs;

  const activeColor = isDark ? colors.primary : colors.charcoal;

  return (
    <View
      style={[
        styles.barContainer,
        // Keep the device's gesture/navigation inset clear; 22 is the fallback without one.
        { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom > 0 ? insets.bottom : 22 },
      ]}
    >
      <View style={styles.tabsRow}>
        {tabs.map((tab) => {
          const isActive =
            activeTab === tab.key ||
            pathname === tab.route ||
            (tab.key === 'team' && pathname.startsWith('/(manager)/team')) ||
            (tab.key === 'home' && (pathname === '/(public)' || pathname === '/(public)/' || pathname === '/' || pathname === '/(manager)' || pathname === '/(manager)/'));

          const iconColor = isActive ? activeColor : colors.textSubtle;

          // Shown disabled but still pressable, so the press can explain why.
          const locked = mode === 'manager' && sessionState === 'pending' && ['team', 'matches', 'tournaments'].includes(tab.key);

          const handlePress = () => {
            if (mode === 'manager' && sessionState === 'pending') {
              if (tab.key === 'team' || tab.key === 'matches' || tab.key === 'tournaments') {
                Alert.alert(
                  'الخدمة مقفلة مؤقتًا',
                  'فريقك ما زال في انتظار موافقة الإدارة. ستتمكن من استخدام هذه الخدمة بعد قبول الطلب.'
                );
                return;
              }
            }
            // Replace, not push: switching tabs must not stack pages in the history.
            router.replace(tab.route as any);
          };

          if (mode === 'manager' && isActive) {
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.activePill,
                  { backgroundColor: isDark ? colors.surfaceCard : colors.charcoal, borderColor: colors.border },
                ]}
                onPress={handlePress}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: true }}
              >
                <TabIcon name={tab.icon} color={colors.primary} size={18} active />
                <Text style={[styles.activePillText, { color: colors.primary }]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, locked && styles.tabLocked]}
              onPress={handlePress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive, disabled: locked }}
            >
              <View style={styles.iconWrap}>
                <TabIcon name={tab.icon} color={iconColor} size={ICON_SIZE} active={isActive} />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  { color: isActive ? activeColor : colors.textSubtle },
                  isActive && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              {isActive && <View style={[styles.activeIndicator, { backgroundColor: colors.primary }]} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barContainer: {
    borderTopWidth: 1,
    paddingTop: 8,
    shadowColor: '#101418',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 48,
    paddingVertical: 2,
    position: 'relative',
  },
  tabLocked: { opacity: 0.4 },
  iconWrap: {
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: LABEL_SIZE,
    fontFamily: fontFamily.semibold,
    marginTop: 2,
  },
  tabLabelActive: {
    fontFamily: fontFamily.extrabold,
  },
  activePill: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    minHeight: 48,
  },
  activePillText: {
    fontSize: LABEL_SIZE,
    fontFamily: fontFamily.extrabold,
  },
  activeIndicator: {
    width: 18,
    height: 3,
    borderRadius: 1.5,
    position: 'absolute',
    top: -8,
  },
});
