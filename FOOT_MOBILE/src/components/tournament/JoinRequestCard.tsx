import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getApiErrorMessage } from '@/api/errors';
import { useManagerTournament, useRegisterForTournament } from '@/api/invitations';
import { useAuth } from '@/auth/AuthProvider';
import { Users } from '@/components/icons';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { useToast } from '@/components/ui/Toast';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

const MY_STATUS: Record<string, string> = {
  pending: 'طلب المشاركة قيد مراجعة المنظمين',
  registered: 'فريقك مسجل في هذه البطولة',
  rejected: 'رُفض طلب مشاركة فريقك',
  withdrawn: 'انسحب فريقك من البطولة',
  removed: 'أُزيل فريقك من البطولة',
  disqualified: 'أُقصي فريقك من البطولة',
};

/**
 * A manager asks to join a tournament that still has free places.
 * The request is pending until the organizer approves it (TournamentRegistrationService).
 */
export function JoinRequestCard({ tournamentId }: { tournamentId: number | string }): React.JSX.Element | null {
  const { colors } = useTheme();
  const toast = useToast();
  const { role } = useAuth();
  const isManager = role === 'manager';
  const { data } = useManagerTournament(tournamentId, isManager);
  const register = useRegisterForTournament();
  const [confirm, setConfirm] = useState(false);

  const t = data?.data;
  if (!isManager || !t) return null;

  const mine = t.my_registration && t.my_registration !== 'cancelled' ? MY_STATUS[t.my_registration] : null;
  // Only show the card when there is something to do or to know.
  if (!t.can_register && !mine) return null;

  const send = () =>
    register.mutate(t.id, {
      onSuccess: () => toast.show(tr('أُرسل طلب المشاركة إلى المنظمين'), 'success'),
      onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر إرسال الطلب')), 'error'),
      onSettled: () => setConfirm(false),
    });

  return (
    <View style={[styles.card, { backgroundColor: colors.charcoal }]}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.primary }]}>
          <Users size={18} color={colors.charcoal} />
        </View>
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.textOnDark }]}>
            {mine ?? tr('البطولة تقبل فرقاً جديدة')}
          </Text>
          {!mine ? (
            <Text style={[styles.sub, { color: colors.primary }]}>
              {t.remaining_teams === 1 ? tr('بقي مكان واحد') : tr('بقيت {0} أماكن من {1}', [t.remaining_teams, t.teams_count])}
            </Text>
          ) : null}
        </View>
      </View>
      {t.can_register ? (
        <Button title={tr('طلب المشاركة')} onPress={() => setConfirm(true)} loading={register.isPending} fullWidth />
      ) : null}

      <ConfirmationDialog
        visible={confirm}
        title={tr('إرسال طلب المشاركة؟')}
        description={
          t.requires_registration_fee
            ? tr('سيراجع المنظمون طلبك. البطولة برسوم تسجيل يؤكدها المنظم بعد الدفع.')
            : tr('سيراجع المنظمون طلب فريقك ويصلك إشعار بالقرار.')
        }
        confirmLabel={tr('إرسال')}
        cancelLabel={tr('رجوع')}
        loading={register.isPending}
        onConfirm={send}
        onCancel={() => setConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  sub: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'right' },
});
