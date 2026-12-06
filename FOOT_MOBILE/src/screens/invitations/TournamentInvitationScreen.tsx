import React, { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getApiErrorMessage } from '@/api/errors';
import { useRegisterForTournament, useRespondTournamentInvitation, useTournamentInvitation } from '@/api/invitations';
import { CalendarDays, Clock, MapPin, ShieldCheck, Trophy } from '@/components/icons';
import { formatWhen, StateBadge } from '@/components/invitations/parts';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

const REGISTRATION_LABEL: Record<string, string> = {
  not_started: 'لم يبدأ التسجيل',
  pending: 'طلب التسجيل قيد المراجعة',
  registered: 'الفريق مسجل رسمياً',
  rejected: 'رُفض طلب التسجيل',
  cancelled: 'أُلغي التسجيل',
  withdrawn: 'انسحب الفريق',
  removed: 'أُزيل الفريق',
  disqualified: 'أُقصي الفريق',
};

/**
 * Accepting = "أبدي اهتمامي بالمشاركة". It never registers the team:
 * registration is a second, explicit step that follows the tournament's own rules.
 */
export default function TournamentInvitationScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useTournamentInvitation(id);
  const respond = useRespondTournamentInvitation();
  const register = useRegisterForTournament();
  const [confirm, setConfirm] = useState<'accept' | 'decline' | 'register' | null>(null);

  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const inv = data.data;
  const t = inv.tournament;
  const open = inv.state === 'sent' || inv.state === 'viewed';
  const cover = resolveImageUrl(t?.cover_url);

  const run = () => {
    if (!confirm) return;
    if (confirm === 'register') {
      if (!t) return;
      register.mutate(t.id, {
        onSuccess: () => {
          toast.show(tr('أُرسل طلب التسجيل وهو الآن قيد المراجعة'), 'success');
          void refetch();
        },
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر تسجيل الفريق')), 'error'),
        onSettled: () => setConfirm(null),
      });
      return;
    }
    respond.mutate(
      { id: inv.id, accept: confirm === 'accept' },
      {
        onSuccess: () => toast.show(confirm === 'accept' ? tr('تم تأكيد اهتمامك بالمشاركة') : tr('تم إرسال اعتذارك'), 'success'),
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر إرسال الرد')), 'error'),
        onSettled: () => setConfirm(null),
      },
    );
  };

  const facts = [
    t?.start_date ? { icon: CalendarDays, text: tr('تنطلق {0}', [t.start_date]) } : null,
    t?.location ? { icon: MapPin, text: t.location } : null,
    t?.registration_end_at ? { icon: Clock, text: tr('آخر أجل للتسجيل {0}', [formatWhen(t.registration_end_at)]) } : null,
    inv.expires_at && open ? { icon: Clock, text: tr('آخر أجل للرد {0}', [formatWhen(inv.expires_at)]) } : null,
    inv.team ? { icon: ShieldCheck, text: tr('الفريق المدعو: {0}', [inv.team.name]) } : null,
  ].filter((f): f is { icon: typeof Trophy; text: string } => f !== null);

  const reg = inv.registration;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.hero, { backgroundColor: colors.charcoal }]}>
          {cover ? <Image source={{ uri: cover }} style={styles.cover} resizeMode="cover" /> : null}
          <View style={[styles.disc, { backgroundColor: colors.surface }]}>
            {t?.logo_url ? <TeamLogo logoUrl={t.logo_url} size={56} /> : <Trophy size={30} color={colors.charcoal} />}
          </View>
          <Text style={[styles.kicker, { color: colors.primary }]}>{tr(tr('دعوة للمشاركة في بطولة'))}</Text>
          <Text style={[styles.title, { color: colors.textOnDark }]}>{t?.name ?? '—'}</Text>
          {inv.sender_name ? <Text style={[styles.sub, { color: colors.textOnDark }]}>{tr('من اللجنة المنظمة · {0}', [inv.sender_name])}</Text> : null}
          <StateBadge state={inv.state} tournament />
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
            <Text style={[styles.label, { color: colors.textMuted }]}>{tr(tr('رسالة اللجنة'))}</Text>
            <Text style={[styles.note, { color: colors.text }]}>{inv.message}</Text>
          </View>
        ) : null}

        {open ? (
          <View style={styles.actions}>
            <Text style={[styles.explain, { color: colors.textMuted }]}>
              {tr('القبول يعني أنك مهتم بالمشاركة. تسجيل الفريق رسمياً خطوة منفصلة بعد القبول.')}
            </Text>
            <Button title={tr('أبدي اهتمامي بالمشاركة')} onPress={() => setConfirm('accept')} fullWidth />
            <Button title={tr('الاعتذار')} variant="outline" onPress={() => setConfirm('decline')} fullWidth />
          </View>
        ) : null}

        {inv.state === 'accepted' ? (
          <View style={[styles.panel, { backgroundColor: colors.primaryMuted, borderColor: colors.primary }]}>
            <Text style={[styles.regTitle, { color: colors.text }]}>{REGISTRATION_LABEL[reg.status] ?? reg.status}</Text>
            {reg.next_action === 'register' ? (
              <>
                <Text style={[styles.explain, { color: colors.textMuted }]}>
                  {tr('أكمل تسجيل فريقك ليراجعه المنظمون. يمكنك العودة لاحقاً قبل انتهاء أجل التسجيل.')}
                </Text>
                <Button title={tr('تسجيل الفريق')} onPress={() => setConfirm('register')} loading={register.isPending} fullWidth />
              </>
            ) : reg.next_action === 'registration_closed' ? (
              <Text style={[styles.explain, { color: colors.textMuted }]}>{tr(tr('التسجيل غير مفتوح حالياً في هذه البطولة.'))}</Text>
            ) : null}
            {t ? (
              <Button
                title={tr('صفحة البطولة')}
                variant="ghost"
                onPress={() => router.push(`/(public)/tournaments/${t.id}` as never)}
                fullWidth
              />
            ) : null}
          </View>
        ) : null}

        {!open && inv.state !== 'accepted' ? (
          <Text style={[styles.closed, { color: colors.textMuted }]}>
            {inv.state === 'declined' ? tr('اعتذرت عن هذه الدعوة.') : inv.state === 'expired' ? tr('انتهت مهلة الرد على هذه الدعوة.') : tr('ألغت اللجنة هذه الدعوة.')}
          </Text>
        ) : null}
      </ScrollView>

      <ConfirmationDialog
        visible={confirm !== null}
        title={confirm === 'accept' ? tr('تأكيد الاهتمام بالمشاركة؟') : confirm === 'decline' ? tr('الاعتذار عن الدعوة؟') : tr('إرسال طلب التسجيل؟')}
        description={
          confirm === 'accept'
            ? tr('ستعلم اللجنة أنك مهتم. لن يُسجَّل فريقك تلقائياً.')
            : confirm === 'decline'
              ? tr('ستعلم اللجنة أنك لن تشارك.')
              : tr('سيُرسل طلب تسجيل {0} للمراجعة حسب شروط البطولة.', [inv.team?.name ?? 'فريقك'])
        }
        confirmLabel={confirm === 'decline' ? tr('اعتذار') : tr('تأكيد')}
        cancelLabel={tr('رجوع')}
        destructive={confirm === 'decline'}
        loading={respond.isPending || register.isPending}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  loader: { marginTop: 40 },
  hero: { borderRadius: 22, padding: 20, alignItems: 'center', gap: 8, overflow: 'hidden' },
  cover: { position: 'absolute', top: 0, start: 0, end: 0, bottom: 0, opacity: 0.25 },
  disc: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 12, fontFamily: fontFamily.extrabold },
  title: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'center' },
  sub: { fontSize: 13, fontFamily: fontFamily.semibold, opacity: 0.85, textAlign: 'center' },
  panel: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  factIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  label: { fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right' },
  note: { fontSize: 15, fontFamily: fontFamily.regular, lineHeight: 24, textAlign: 'right' },
  actions: { gap: 10 },
  explain: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'right', lineHeight: 20 },
  regTitle: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },
  closed: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'center', marginTop: 8 },
});
