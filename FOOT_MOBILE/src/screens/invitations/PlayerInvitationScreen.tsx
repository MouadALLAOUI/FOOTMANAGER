import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { getApiErrorMessage } from '@/api/errors';
import { usePlayerInvitation } from '@/api/invitations';
import { useRespondToApplication } from '@/api/team';
import { CalendarDays, Clock, MapPin, Users } from '@/components/icons';
import { formatWhen, StateBadge } from '@/components/invitations/parts';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

/**
 * A call-up as the player sees it. Opening it marks it "viewed" on the server.
 * Accepting uses the existing respond endpoint, which applies the join-the-match rules.
 */
export default function PlayerInvitationScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = usePlayerInvitation(id);
  const respond = useRespondToApplication();
  const [confirm, setConfirm] = useState<'accept' | 'decline' | null>(null);

  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const inv = data.data;
  const match = inv.match;
  const open = inv.state === 'sent' || inv.state === 'viewed';

  const answer = (action: 'accept' | 'decline') =>
    respond.mutate(
      { id: inv.id, action },
      {
        onSuccess: () => {
          toast.show(action === 'accept' ? tr('تم قبول الدعوة') : tr('تم إرسال اعتذارك'), 'success');
          void qc.invalidateQueries({ queryKey: ['invitations'] });
        },
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر إرسال الرد')), 'error'),
        onSettled: () => setConfirm(null),
      },
    );

  const facts = [
    match?.match_datetime ? { icon: CalendarDays, text: formatWhen(match.match_datetime) } : null,
    match?.stadium ? { icon: MapPin, text: [match.stadium.name, match.stadium.city].filter(Boolean).join(' · ') } : null,
    match?.player_format ? { icon: Users, text: match.player_format } : null,
    inv.expires_at && open ? { icon: Clock, text: tr('آخر أجل للرد {0}', [formatWhen(inv.expires_at)]) } : null,
  ].filter((f): f is { icon: typeof CalendarDays; text: string } => f !== null);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.hero, { backgroundColor: colors.charcoal }]}>
          <View style={[styles.disc, { backgroundColor: colors.surface }]}>
            <TeamLogo logoUrl={match?.team?.logo_url} size={56} />
          </View>
          <Text style={[styles.kicker, { color: colors.primary }]}>{tr(tr('دعوة للمشاركة في مباراة'))}</Text>
          <Text style={[styles.title, { color: colors.textOnDark }]}>{match?.team?.name ?? '—'}</Text>
          {inv.sender_name ? <Text style={[styles.sub, { color: colors.textOnDark }]}>{tr('من {0}', [inv.sender_name])}</Text> : null}
          <StateBadge state={inv.state} />
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {facts.map((f) => {
            const Icon = f.icon;
            return (
              <View key={f.text} style={styles.fact}>
                <View style={[styles.factIcon, { backgroundColor: colors.primary }]}>
                  <Icon size={14} color={colors.charcoal} />
                </View>
                <Text style={[styles.factText, { color: colors.text }]}>{f.text}</Text>
              </View>
            );
          })}
        </View>

        {inv.message ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{tr(tr('رسالة الفريق'))}</Text>
            <Text style={[styles.note, { color: colors.text }]}>{inv.message}</Text>
          </View>
        ) : null}

        {open ? (
          <View style={styles.actions}>
            <Button title={tr('قبول الدعوة')} onPress={() => setConfirm('accept')} fullWidth />
            <Button title={tr('الاعتذار')} variant="outline" onPress={() => setConfirm('decline')} fullWidth />
          </View>
        ) : (
          <Text style={[styles.closed, { color: colors.textMuted }]}>
            {inv.state === 'accepted'
              ? tr('قبلت هذه الدعوة.')
              : inv.state === 'declined'
                ? tr('اعتذرت عن هذه الدعوة.')
                : inv.state === 'expired'
                  ? tr('انتهت مهلة الرد على هذه الدعوة.')
                  : tr('ألغى الفريق هذه الدعوة.')}
          </Text>
        )}
      </ScrollView>

      <ConfirmationDialog
        visible={confirm !== null}
        title={confirm === 'accept' ? tr('تأكيد الحضور؟') : tr('الاعتذار عن الدعوة؟')}
        description={confirm === 'accept' ? tr('سيعلم الفريق أنك ستشارك في المباراة.') : tr('سيعلم الفريق أنك لن تشارك.')}
        confirmLabel={confirm === 'accept' ? tr('قبول') : tr('اعتذار')}
        cancelLabel={tr('رجوع')}
        destructive={confirm === 'decline'}
        loading={respond.isPending}
        onConfirm={() => confirm && answer(confirm)}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  loader: { marginTop: 40 },
  hero: { borderRadius: 22, padding: 20, alignItems: 'center', gap: 8 },
  disc: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 12, fontFamily: fontFamily.extrabold },
  title: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'center' },
  sub: { fontSize: 13, fontFamily: fontFamily.semibold, opacity: 0.8 },
  panel: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  factIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  label: { fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right' },
  note: { fontSize: 15, fontFamily: fontFamily.regular, lineHeight: 24, textAlign: 'right' },
  actions: { gap: 10 },
  closed: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'center', marginTop: 8 },
});
