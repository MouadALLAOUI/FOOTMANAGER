import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';

import { getApiErrorMessage } from '@/api/errors';
import {
  useIncomingTournamentInvitations,
  useInvitationPreferences,
  useOutgoingPlayerInvitations,
  useUpdateInvitationPreferences,
  type InvitationFilter,
  type PlayerInvitation,
  type TournamentInvitationItem,
} from '@/api/invitations';
import { ChevronLeft, Trophy, UserPlus } from '@/components/icons';
import { formatWhen, StateBadge } from '@/components/invitations/parts';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type Tab = 'incoming' | 'outgoing';

const FILTERS: { key: InvitationFilter | 'all'; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'pending', label: 'بانتظار الرد' },
  { key: 'accepted', label: 'المقبولة' },
  { key: 'declined', label: 'المعتذر عنها' },
  { key: 'expired', label: 'المنتهية' },
];

export default function ManagerInvitationsScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('incoming');
  const [filter, setFilter] = useState<InvitationFilter | 'all'>('all');

  const incoming = useIncomingTournamentInvitations(filter === 'all' ? undefined : filter);
  const outgoing = useOutgoingPlayerInvitations();
  const prefs = useInvitationPreferences();
  const updatePrefs = useUpdateInvitationPreferences();

  const incomingRows = useMemo(() => (incoming.data?.pages ?? []).flatMap((p) => p.data), [incoming.data]);
  const outgoingRows = useMemo(() => {
    const all = (outgoing.data?.pages ?? []).flatMap((p) => p.data);
    if (filter === 'all') return all;
    if (filter === 'pending') return all.filter((r) => r.state === 'sent' || r.state === 'viewed');
    return all.filter((r) => r.state === filter);
  }, [outgoing.data, filter]);

  const active = tab === 'incoming' ? incoming : outgoing;
  const accepts = prefs.data?.data.accepts_tournament_invitations ?? true;

  const header = (
    <View style={styles.gap}>
      <Text style={[styles.h1, { color: colors.text }]}>{tr(tr('الدعوات'))}</Text>
      <View style={[styles.segment, { backgroundColor: colors.bgMuted }]}>
        {(['incoming', 'outgoing'] as Tab[]).map((k) => {
          const on = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.segmentBtn, on && { backgroundColor: colors.charcoal }]}
            >
              <Text style={[styles.segmentText, { color: on ? colors.textOnDark : colors.text }]}>
                {k === 'incoming' ? tr('الواردة') : tr('الصادرة')}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'outgoing' ? (
        <Button
          title={tr('دعوة لاعبين')}
          leftIcon={<UserPlus size={18} color={colors.charcoal} />}
          onPress={() => router.push('/(manager)/invitations/new' as never)}
          fullWidth
        />
      ) : null}

      <View style={styles.chips}>
        {FILTERS.map((f) => {
          const on = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}
            >
              <Text style={[styles.chipText, { color: colors.charcoal }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const footer = (
    <View style={[styles.pref, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.flex}>
        <Text style={[styles.prefTitle, { color: colors.text }]}>{tr(tr('استقبال دعوات البطولات'))}</Text>
        <Text style={[styles.prefSub, { color: colors.textMuted }]}>{tr(tr('عند الإيقاف لن يظهر فريقك للجان المنظمة.'))}</Text>
      </View>
      <Switch
        value={accepts}
        disabled={prefs.isLoading || updatePrefs.isPending}
        onValueChange={(v) =>
          updatePrefs.mutate(v, { onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر حفظ الإعداد')), 'error') })
        }
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={colors.surface}
        accessibilityLabel={tr('استقبال دعوات البطولات')}
      />
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <FlatList<TournamentInvitationItem | PlayerInvitation>
        data={tab === 'incoming' ? incomingRows : outgoingRows}
        keyExtractor={(i) => `${i.kind}-${i.id}`}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View style={styles.gap}>
            {active.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : null}
            {footer}
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (active.hasNextPage && !active.isFetchingNextPage) void active.fetchNextPage();
        }}
        renderItem={({ item }) =>
          item.kind === 'tournament_team' ? (
            <Pressable
              onPress={() => router.push({ pathname: '/(manager)/invitations/tournament/[id]', params: { id: String(item.id) } } as never)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
            >
              <View style={[styles.logo, { backgroundColor: colors.bgMuted }]}>
                {item.tournament?.logo_url ? <TeamLogo logoUrl={item.tournament.logo_url} size={40} /> : <Trophy size={22} color={colors.text} />}
              </View>
              <View style={styles.flex}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{item.tournament?.name ?? '—'}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                  {[item.team?.name, formatWhen(item.created_at)].filter(Boolean).join(' · ')}
                </Text>
                <StateBadge state={item.state} tournament />
              </View>
              <ChevronLeft size={18} color={colors.textMuted} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() =>
                item.match && router.push({ pathname: '/(manager)/invitations/match/[id]', params: { id: String(item.match.id) } } as never)
              }
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
            >
              <Avatar uri={item.player?.photo_url ?? undefined} name={item.player?.name ?? ''} size="md" />
              <View style={styles.flex}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{item.player?.name ?? '—'}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                  {[tr('مباراة'), formatWhen(item.match?.match_datetime)].filter(Boolean).join(' · ')}
                </Text>
                <StateBadge state={item.state} />
              </View>
              <ChevronLeft size={18} color={colors.textMuted} />
            </Pressable>
          )
        }
        ListEmptyComponent={
          active.isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : active.isError ? (
            <ErrorState error={active.error} onRetry={() => void active.refetch()} />
          ) : (
            <EmptyState
              title={tab === 'incoming' ? tr('لا توجد دعوات واردة') : tr('لم ترسل دعوات بعد')}
              description={tab === 'incoming' ? tr('تظهر هنا دعوات اللجان المنظمة للمشاركة في البطولات.') : tr('ادعُ لاعبين من مدينتك للمشاركة في مبارياتك.')}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  gap: { gap: 12, marginBottom: 12 },
  flex: { flex: 1, gap: 4 },
  loader: { marginTop: 32 },
  h1: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'right' },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontFamily: fontFamily.extrabold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  chipText: { fontSize: 12, fontFamily: fontFamily.bold },
  sep: { height: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12, minHeight: 72 },
  logo: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  meta: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },
  pref: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 12 },
  prefTitle: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  prefSub: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },
});
