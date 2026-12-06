import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, CheckCircle, Clock, FileCheck, MapPin, Send, Terminal, Trophy, Users } from '@/components/icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '@/auth/AuthProvider';
import { useAdminApprovalFeed } from '@/api/adminApprovals';
import { useTerrainCatalog } from '@/api/managerBookings';
import { usePublicTournaments } from '@/api/publicTournaments';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DebugLogsModal } from '@/components/debug/DebugLogsModal';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { sendLocalTestNotification } from '@/services/notifications/push-notifications';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, sizes } from '@/theme/spacing';
import { tr } from '@/i18n/tr';

// Corner radius for dashboard cards and tiles (spec: 12px).
const CARD_RADIUS = 12;

export default function AdminHome(): React.JSX.Element {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();

  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const handleTestNotification = async () => {
    setTesting(true);
    setTestStatus(null);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const res = await sendLocalTestNotification(
        'FootMANAGER Test Notification',
        tr('تذكير تجريبي من لوحة المشرف: تم حجز ملعب Oasis اليوم الساعة 18:00'),
      );

      if (res.success) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTestStatus(t('admin.notifSuccess', 'تم إرسال الإشعار بنجاح!'));
        toast.show(t('admin.notifToast', 'تم إرسال الإشعار التجريبي بنجاح عبر الجهاز'), 'success');
      } else {
        setTestStatus(res.message);
        toast.show(res.message, 'info');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to send';
      setTestStatus(msg);
      toast.show(msg, 'error');
    } finally {
      setTesting(false);
    }
  };

  const greeting = user?.name
    ? locale === 'ar'
      ? tr('مرحباً المدير {0}', [user.name])
      : `Welcome Admin ${user.name}`
    : t('admin.welcome', 'لوحة تحكم المشرف');

  const { data: approvalsData } = useAdminApprovalFeed();
  const { data: catalogData } = useTerrainCatalog();
  const { data: tournamentsData } = usePublicTournaments();

  const pendingCount =
    (approvalsData?.managers?.length ?? 0) +
    (approvalsData?.owners?.length ?? 0) +
    (approvalsData?.committees?.length ?? 0);

  const stadiumsCount = catalogData?.stadiums?.length ?? 0;
  const tournamentsCount = tournamentsData?.meta?.total ?? tournamentsData?.data?.length ?? 0;

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header with admin badge */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <View style={styles.badgeLine}>
              <Badge label={t('role.admin', 'المشرف العام')} variant="approved" />
            </View>
            <Text style={[styles.greetingTitle, { color: colors.text }]}>{greeting}</Text>
            <Text style={[styles.greetingSub, { color: colors.textMuted }]}>
              {t('admin.dashboardDesc', 'لوحة التحكم وإدارة المنصة والخدمات')}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(admin)/profile' as never)}
            accessibilityRole="button"
            accessibilityLabel={t('nav.profile', 'الملف الشخصي')}
          >
            <Avatar uri={user?.avatar_thumbnail_url ?? user?.avatar_url} name={user?.name ?? 'Admin'} size="md" />
          </Pressable>
        </View>

        {/* KPI overview. Only counts the app returns; no total-users endpoint exists, so that tile shows "—". */}
        <View style={styles.kpiGrid}>
          <KpiTile
            icon={Clock}
            count={pendingCount}
            label={t('admin.pendingApprovals', 'طلبات معلقة')}
            onPress={() => router.push('/(admin)/approvals' as never)}
            colors={colors}
            styles={styles}
          />
          <KpiTile
            icon={Users}
            count="—"
            label={t('admin.totalUsers', 'المستخدمين')}
            onPress={() => router.push('/(admin)/users' as never)}
            colors={colors}
            styles={styles}
          />
          <KpiTile icon={MapPin} count={stadiumsCount} label={t('admin.totalFields', 'الملاعب')} colors={colors} styles={styles} />
          <KpiTile icon={Trophy} count={tournamentsCount} label={t('admin.totalTournaments', 'البطولات')} colors={colors} styles={styles} />
        </View>

        {/* Notification testing */}
        <Card style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <View style={[styles.panelIconWrap, { backgroundColor: colors.primaryMuted }]}>
              <Bell size={24} color={colors.text} />
            </View>
            <View style={styles.panelTitleWrap}>
              <Text style={[styles.panelTitle, { color: colors.text }]}>
                {t('admin.notificationCenterTitle', 'مركز اختبار الإشعارات')}
              </Text>
              <Text style={[styles.panelSubtitle, { color: colors.textMuted }]}>
                {t('admin.notificationCenterDesc', 'إرسال إشعارات فورية عبر Expo Notifications وتأكيد وصولها على جهازك')}
              </Text>
            </View>
          </View>

          {testStatus ? (
            <View style={[styles.statusBanner, { backgroundColor: colors.primaryMuted, borderColor: colors.primary }]}>
              <CheckCircle size={16} color={colors.text} />
              <Text style={[styles.statusBannerText, { color: colors.text }]}>{testStatus}</Text>
            </View>
          ) : null}

          <Button
            title={t('admin.sendTestNotif', 'إرسال إشعار تجريبي (Test Notification)')}
            leftIcon={<Send size={18} color={colors.textOnPrimary} />}
            onPress={() => void handleTestNotification()}
            loading={testing}
            disabled={testing}
            size="lg"
            fullWidth
          />
        </Card>

        {/* Logs and bugs inspector */}
        <Card style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <View style={[styles.panelIconWrap, { backgroundColor: colors.bgMuted }]}>
              <Terminal size={24} color={colors.text} />
            </View>
            <View style={styles.panelTitleWrap}>
              <Text style={[styles.panelTitle, { color: colors.text }]}>
                {tr('سجل أخطاء وعمليات التطبيق (Logs & Bugs)')}
              </Text>
              <Text style={[styles.panelSubtitle, { color: colors.textMuted }]}>
                {tr('معاينة جميع أخطاء التطبيق وطلبات الـ API لحظياً وتصديرها للتحليل')}
              </Text>
            </View>
          </View>

          <Button
            title={tr('عرض سجل الأخطاء (Inspect Logs & Bugs)')}
            variant="secondary"
            onPress={() => setShowLogsModal(true)}
            size="lg"
            fullWidth
          />
        </Card>

        {/* Quick actions */}
        <View style={styles.sectionHeader}>
          <AppText variant="h2" style={{ color: colors.text }}>
            {t('home.quickActions', 'إجراءات سريعة')}
          </AppText>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => router.push('/(admin)/approvals' as never)}
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
          >
            <View style={[styles.actionIconTile, { backgroundColor: colors.primaryMuted }]}>
              <FileCheck size={22} color={colors.text} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.text }]}>
              {t('nav.approvals', 'مراجعة طلبات التسجيل')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(admin)/users' as never)}
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
          >
            <View style={[styles.actionIconTile, { backgroundColor: colors.primaryMuted }]}>
              <Users size={22} color={colors.text} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.text }]}>
              {t('nav.users', 'إدارة المستخدمين والفرق')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <DebugLogsModal visible={showLogsModal} onClose={() => setShowLogsModal(false)} />
    </Screen>
  );
}

function KpiTile({
  icon: Icon,
  count,
  label,
  onPress,
  colors,
  styles,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  count: number | string;
  label: string;
  onPress?: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  styles: ReturnType<typeof makeStyles>;
}): React.JSX.Element {
  const body = (
    <>
      <View style={[styles.kpiIconBox, { backgroundColor: colors.primaryMuted }]}>
        <Icon size={20} color={colors.text} />
      </View>
      <Text style={[styles.kpiCount, { color: colors.text }]}>{count}</Text>
      <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{label}</Text>
    </>
  );
  if (!onPress) {
    return <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{body}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {body}
    </Pressable>
  );
}

const styles = makeStyles();

function makeStyles() {
  return StyleSheet.create({
    scroll: {
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.lg,
      gap: spacing.lg,
      paddingBottom: spacing['4xl'],
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: spacing.xs,
    },
    headerTextWrap: { flex: 1, gap: 4 },
    badgeLine: { alignSelf: 'flex-start', marginBottom: 2 },
    greetingTitle: { fontSize: 22, fontFamily: fontFamily.extrabold },
    greetingSub: { fontSize: 13, fontFamily: fontFamily.medium },

    kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    kpiCard: {
      width: '47.5%',
      padding: spacing.md,
      borderRadius: CARD_RADIUS,
      borderWidth: 1,
      gap: 4,
    },
    kpiIconBox: {
      width: 38,
      height: 38,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    kpiCount: { fontSize: 22, fontFamily: fontFamily.extrabold },
    kpiLabel: { fontSize: 12, fontFamily: fontFamily.semibold },

    panelCard: { padding: spacing.lg, borderRadius: CARD_RADIUS, gap: spacing.md },
    panelHeader: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
    panelIconWrap: {
      width: 48,
      height: 48,
      borderRadius: CARD_RADIUS,
      alignItems: 'center',
      justifyContent: 'center',
    },
    panelTitleWrap: { flex: 1, gap: 4 },
    panelTitle: { fontSize: 16, fontFamily: fontFamily.extrabold },
    panelSubtitle: { fontSize: 12, lineHeight: 16 },
    statusBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: spacing.md,
      borderRadius: CARD_RADIUS,
      borderWidth: 1,
    },
    statusBannerText: { fontSize: 13, fontFamily: fontFamily.bold },

    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs },
    actionRow: { gap: spacing.sm },
    actionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: CARD_RADIUS,
      borderWidth: 1,
      minHeight: sizes.touchTarget,
    },
    actionIconTile: {
      width: 40,
      height: 40,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionBtnText: { flex: 1, fontSize: 15, fontFamily: fontFamily.bold },
  });
}
