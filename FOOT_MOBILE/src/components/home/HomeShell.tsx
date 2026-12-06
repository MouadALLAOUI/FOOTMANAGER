import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { roleLabel } from '@/auth/roles';
import { SectionTitleBanner } from '@/components/home/SectionTitleBanner';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/spacing';
import { QuickActions, type QuickAction } from './QuickActions';
import { NotificationBell } from './NotificationBell';
import { useState } from 'react';
import { Calendar } from '@/components/icons';
import { tr } from '@/i18n/tr';

interface Props {
  quickActions: QuickAction[];
  upcomingTitleKey?: string;
  upcomingFallback?: string;
  /** Real content for roles that have it; replaces the quick actions and the placeholder card. */
  children?: React.ReactNode;
}

export function HomeShell({ quickActions, upcomingTitleKey = 'home.upcoming', upcomingFallback = tr('القادم'), children }: Props): React.JSX.Element {
  const { user, isActivityLocked, activityLock, refreshUser } = useAuth();
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const [refreshing, setRefreshing] = useState(false);

  const displayRole = user?.role ? roleLabel(user.role as never, locale as 'ar' | 'en' | 'fr') : '';
  const greeting = user?.name ? (locale === 'ar' ? tr('مرحباً {0}', [user.name]) : locale === 'fr' ? `Bonjour ${user.name}` : `Welcome ${user.name}`) : t('home.welcome', 'مرحباً');

  const onRefresh = async (): Promise<void> => {
    setRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen scroll={false} padded={false}>
      <ScrollView
        contentContainerStyle={[styles.content, !!children && styles.dense]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.primary} />}
      >
        <View style={styles.greetingRow}>
          <View style={styles.greetingWrap}>
            <Text style={[styles.greeting, !!children && styles.greetingDense, { color: colors.text }]}>{greeting}</Text>
            {displayRole ? <Text style={[styles.role, { color: colors.textMuted }]}>{displayRole}</Text> : null}
            {user?.team && typeof user.team === 'object' ? (
              <Text style={[styles.team, { color: colors.textMuted }]}>{(user.team as Record<string, unknown>).name as string}</Text>
            ) : null}
          </View>
          <View style={styles.headerActions}>
            <NotificationBell />
          </View>
        </View>

        {isActivityLocked ? (
          <View style={[styles.lockBanner, { backgroundColor: colors.amber + '14', borderColor: colors.amber + '30' }]}>
            <Text style={[styles.lockText, { color: colors.amber }]}>{t('profile.activityLocked', 'تم تقييد نشاط حسابك')}</Text>
            {activityLock.reason ? <Text style={[styles.lockReason, { color: colors.textMuted }]}>{activityLock.reason}</Text> : null}
          </View>
        ) : null}

        {user?.status && user.status !== 'approved' ? (
          <View style={[styles.statusCard, { backgroundColor: colors.amber + '14', borderColor: colors.amber + '30' }]}>
            <Text style={[styles.statusText, { color: colors.amber }]}>
              {user.status === 'pending' ? t('auth.pendingTitle', 'قيد المراجعة') : user.status === 'blocked' ? t('auth.blockedTitle', 'محظور') : t('auth.rejectedTitle', 'مرفوض')}
            </Text>
          </View>
        ) : null}

        {children ?? (
          <>
        <View style={styles.section}>
          <SectionTitleBanner title={t('home.quickActions', 'إجراءات سريعة')} />
          <QuickActions actions={quickActions} />
        </View>

        <Card style={styles.upcomingCard}>
          <SectionTitleBanner title={t(upcomingTitleKey, upcomingFallback)} Icon={Calendar} />
          <EmptyState
            title={t('home.noUpcomingTitle', 'لا توجد أنشطة مجدولة')}
            description={t('home.upcomingHint', 'ستظهر هنا الأنشطة والمباريات القادمة فور جدولتها.')}
          />
        </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  dense: { padding: spacing.sm, gap: spacing.sm },
  greetingDense: { fontSize: 18 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greetingWrap: { gap: spacing.xs, paddingVertical: spacing.sm, flex: 1, paddingEnd: spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  greeting: { fontSize: 24, fontFamily: fontFamily.extrabold },
  role: { fontSize: 13, fontFamily: fontFamily.bold },
  team: { fontSize: 13, fontFamily: fontFamily.semibold },
  upcomingCard: { padding: spacing.lg, borderRadius: radius.large },
  lockBanner: { padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, gap: 4 },
  lockText: { fontSize: 12, fontFamily: fontFamily.bold },
  lockReason: { fontSize: 11, lineHeight: 16 },
  statusCard: { padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, alignItems: 'center' },
  statusText: { fontSize: 12, fontFamily: fontFamily.bold },
  section: {},
  empty: { fontSize: 13, textAlign: 'center', marginTop: spacing.sm, fontStyle: 'italic' },
  hint: { fontSize: 11, textAlign: 'center', lineHeight: 16 },
});
