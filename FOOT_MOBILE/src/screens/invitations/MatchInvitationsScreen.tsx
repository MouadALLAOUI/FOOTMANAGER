import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getApiErrorMessage } from '@/api/errors';
import { useMatchInvitations, usePlayerInvitationAction, type InvitationState, type PlayerInvitation } from '@/api/invitations';
import { UserPlus } from '@/components/icons';
import { CountChips, formatWhen, POSITION_LABEL, StateBadge } from '@/components/invitations/parts';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

/** Manager follows the answers to the call-ups of one match. Refreshes every 30 s. */
export default function MatchInvitationsScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [filter, setFilter] = useState<InvitationState | 'all'>('all');
  const [cancelTarget, setCancelTarget] = useState<PlayerInvitation | null>(null);

  const { data, isLoading, isError, error, refetch, dataUpdatedAt } = useMatchInvitations(id);
  const action = usePlayerInvitationAction();

  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const { match, counts, invitations } = data.data;
  const rows = invitations.filter((i) =>
    filter === 'all' ? true : filter === 'sent' ? i.state === 'sent' || i.state === 'viewed' : i.state === filter,
  );
  const updated = new Date(dataUpdatedAt);
  const pad = (n: number) => String(n).padStart(2, '0');

  const run = (inv: PlayerInvitation, kind: 'cancel' | 'remind') =>
    action.mutate(
      { id: inv.id, action: kind },
      {
        onSuccess: () => toast.show(kind === 'cancel' ? tr('تم إلغاء الدعوة') : tr('تم إرسال التذكير'), 'success'),
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر تنفيذ الإجراء')), 'error'),
        onSettled: () => setCancelTarget(null),
      },
    );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <FlatList
        data={rows}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.gap}>
            <View style={[styles.hero, { backgroundColor: colors.charcoal }]}>
              <Text style={[styles.heroTitle, { color: colors.textOnDark }]}>{match.team?.name ?? tr('المباراة')}</Text>
              <Text style={[styles.heroSub, { color: colors.textOnDark }]}>
                {[formatWhen(match.match_datetime), match.stadium?.name, match.player_format].filter(Boolean).join(' · ')}
              </Text>
              <View style={styles.heroStats}>
                <Stat label={tr('مقبولة')} value={counts.accepted} accent />
                <Stat label={tr('بانتظار الرد')} value={counts.sent + counts.viewed} />
                <Stat label={tr('اعتذر')} value={counts.declined} />
              </View>
            </View>
            <Button
              title={tr('دعوة لاعبين آخرين')}
              variant="outline"
              leftIcon={<UserPlus size={18} color={colors.text} />}
              onPress={() => router.push({ pathname: '/(manager)/invitations/new', params: { matchId: String(match.id) } } as never)}
              fullWidth
            />
            <CountChips counts={counts} value={filter} onChange={setFilter} />
            <Text style={[styles.updated, { color: colors.textSubtle }]}>
              {tr('آخر تحديث {0}:{1}', [pad(updated.getHours()), pad(updated.getMinutes())])}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardTop}>
              <Avatar uri={item.player?.photo_url ?? undefined} name={item.player?.name ?? ''} size="md" />
              <View style={styles.flex}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{item.player?.name ?? '—'}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                  {[item.player?.position ? POSITION_LABEL[item.player.position] ?? item.player.position : null,
                    item.responded_at ? tr('الرد {0}', [formatWhen(item.responded_at)]) : tr('أُرسلت {0}', [formatWhen(item.created_at)])]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <StateBadge state={item.state} />
            </View>
            {item.state === 'sent' || item.state === 'viewed' ? (
              <View style={styles.actions}>
                {item.can_remind ? (
                  <Pressable onPress={() => run(item, 'remind')} accessibilityRole="button" style={[styles.actionBtn, { borderColor: colors.border }]}>
                    <Text style={[styles.actionText, { color: colors.text }]}>{tr(tr('تذكير'))}</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => setCancelTarget(item)} accessibilityRole="button" style={[styles.actionBtn, { borderColor: colors.border }]}>
                  <Text style={[styles.actionText, { color: colors.danger }]}>{tr(tr('إلغاء الدعوة'))}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
        ListEmptyComponent={<EmptyState title={tr('لا توجد دعوات هنا')} description={tr('ادعُ لاعبين لهذه المباراة لتتابع ردودهم.')} />}
      />

      <ConfirmationDialog
        visible={Boolean(cancelTarget)}
        title={tr('إلغاء الدعوة؟')}
        description={tr('سيتوقف {0} عن رؤية هذه الدعوة.', [cancelTarget?.player?.name ?? 'اللاعب'])}
        confirmLabel={tr('إلغاء الدعوة')}
        cancelLabel={tr('رجوع')}
        destructive
        loading={action.isPending}
        onConfirm={() => cancelTarget && run(cancelTarget, 'cancel')}
        onCancel={() => setCancelTarget(null)}
      />
    </View>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: accent ? colors.primary : 'rgba(255,255,255,0.08)' }]}>
      <Text style={[styles.statValue, { color: accent ? colors.charcoal : colors.textOnDark }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: accent ? colors.charcoal : colors.textOnDark }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  gap: { gap: 12, marginBottom: 12 },
  flex: { flex: 1 },
  loader: { marginTop: 40 },
  hero: { borderRadius: 22, padding: 18, gap: 6 },
  heroTitle: { fontSize: 20, fontFamily: fontFamily.black, textAlign: 'right' },
  heroSub: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right', opacity: 0.8 },
  heroStats: { flexDirection: 'row', gap: 8, marginTop: 8 },
  stat: { flex: 1, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  statValue: { fontSize: 20, fontFamily: fontFamily.black },
  statLabel: { fontSize: 11, fontFamily: fontFamily.bold },
  updated: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'right' },
  sep: { height: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  meta: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 13, fontFamily: fontFamily.extrabold },
});
