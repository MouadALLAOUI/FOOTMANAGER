import { StyleSheet, View } from 'react-native';

import { useMySubscription } from '@/api/subscription';
import { Trophy } from '@/components/icons';
import { Card } from '@/components/ui/Card';
import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing, radius } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

const STATE_TEXT: Record<string, [string, string]> = {
  pending: ['plan.pending', 'بانتظار تأكيد الدفع'],
  past_due: ['plan.pastDue', 'تعذّر الدفع، المزايا متوقفة مؤقتاً'],
  cancelled: ['plan.cancelled', 'تم إلغاء الاشتراك'],
  expired: ['plan.expired', 'انتهى الاشتراك'],
};

/** «خطتي»: shows the plan and its state, nothing to buy or change here. */
export function MyPlanCard(): React.JSX.Element | null {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { data } = useMySubscription();

  if (!data?.plan) return null;

  const active = data.subscription;
  const latest = data.latest_subscription;
  const notice = !active && latest ? STATE_TEXT[latest.status] : undefined;
  const endDate = active?.ends_at ? new Date(active.ends_at).toLocaleDateString('ar-MA') : null;

  return (
    <Card>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: colors.primaryMuted }]}>
          <Trophy size={18} color={colors.text} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.text }]}>{t('plan.title', 'خطتي')}: {data.plan.name}</Text>
          <Text style={[styles.sub, { color: notice ? colors.danger : colors.textMuted }]}>
            {notice
              ? t(notice[0], notice[1])
              : endDate
                ? tr('{0} {1}', [t('plan.activeUntil', 'نشطة حتى'), endDate])
                : t('plan.free', 'الباقة المجانية')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2 },
});
