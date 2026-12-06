import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useCommitteeTournament } from '@/api/committeeTournaments';
import { getApiErrorMessage } from '@/api/errors';
import {
  useCommitteeInvitationAction,
  useCommitteeInvitations,
  useDiscoverTeams,
  useSendTournamentInvitations,
  useToggleTeamFavorite,
  type DiscoveredTeam,
  type InvitationState,
  type TournamentInvitationItem,
} from '@/api/invitations';
import { MapPin, Search, Star } from '@/components/icons';
import { ComposeSheet, CountChips, formatWhen, PickRow, StateBadge, useDebounced } from '@/components/invitations/parts';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type Tab = 'invite' | 'track';

const REG: Record<string, string> = {
  not_started: 'لم يسجل بعد',
  pending: 'طلب تسجيل قيد المراجعة',
  registered: 'مسجل رسمياً',
  rejected: 'رُفض التسجيل',
};

/** Organizer invites teams to one tournament and follows the answers. Interest only: no team is registered here. */
export default function CommitteeInvitationsScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tournament = useCommitteeTournament(id).data?.data;

  const [tab, setTab] = useState<Tab>('invite');
  const [city, setCity] = useState('');
  const [search, setSearch] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [notInvited, setNotInvited] = useState(false);
  const [selected, setSelected] = useState<Map<number, DiscoveredTeam>>(new Map());
  const [composing, setComposing] = useState(false);
  const [composeRun, setComposeRun] = useState(0);
  const [filter, setFilter] = useState<InvitationState | 'all'>('all');
  const [cancelTarget, setCancelTarget] = useState<TournamentInvitationItem | null>(null);

  const typedCity = useDebounced(city.trim());
  const typedSearch = useDebounced(search.trim());
  const params = useMemo(
    () => ({ city: typedCity, search: typedSearch || undefined, favorites: favoritesOnly, not_invited: notInvited }),
    [typedCity, typedSearch, favoritesOnly, notInvited],
  );
  const discover = useDiscoverTeams(id, params);
  const send = useSendTournamentInvitations(id);
  const favorite = useToggleTeamFavorite();
  const track = useCommitteeInvitations(tab === 'track' ? id : undefined);
  const action = useCommitteeInvitationAction(id);

  const teams = useMemo(() => (discover.data?.pages ?? []).flatMap((p) => p.data), [discover.data]);
  const tracked = track.data?.data;
  const trackRows = (tracked?.invitations ?? []).filter((i) =>
    filter === 'all' ? true : filter === 'sent' ? i.state === 'sent' || i.state === 'viewed' : i.state === filter,
  );

  const toggle = (team: DiscoveredTeam) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(team.id)) next.delete(team.id);
      else next.set(team.id, team);
      return next;
    });

  const onSend = (note: string) =>
    send.mutate(
      { team_ids: [...selected.keys()], message: note || null },
      {
        onSuccess: (res) => {
          const skipped = Object.keys(res.data.skipped).length;
          toast.show(skipped > 0 ? tr('أُرسلت {0} دعوة، وتعذّر {1}', [res.data.sent.length, skipped]) : tr('أُرسلت {0} دعوة', [res.data.sent.length]), 'success');
          setComposing(false);
          setSelected(new Map());
          setTab('track');
        },
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر إرسال الدعوات')), 'error'),
      },
    );

  const run = (inv: TournamentInvitationItem, kind: 'cancel' | 'remind') =>
    action.mutate(
      { id: inv.id, action: kind },
      {
        onSuccess: () => toast.show(kind === 'cancel' ? tr('تم إلغاء الدعوة') : tr('تم إرسال التذكير'), 'success'),
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر تنفيذ الإجراء')), 'error'),
        onSettled: () => setCancelTarget(null),
      },
    );

  const head = (
    <View style={styles.gap}>
      <Text style={[styles.h1, { color: colors.text }]}>{tr(tr('دعوة الفرق'))}</Text>
      {tournament ? <Text style={[styles.sub, { color: colors.textMuted }]}>{tournament.name}</Text> : null}
      <View style={[styles.segment, { backgroundColor: colors.bgMuted }]}>
        {(['invite', 'track'] as Tab[]).map((k) => {
          const on = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.segmentBtn, on && { backgroundColor: colors.charcoal }]}
            >
              <Text style={[styles.segmentText, { color: on ? colors.textOnDark : colors.text }]}>{k === 'invite' ? tr('إرسال دعوات') : tr('المتابعة')}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  if (tab === 'track') {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        <FlatList
          data={trackRows}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListHeaderComponent={
            <View style={styles.gap}>
              {head}
              {tracked ? <CountChips counts={tracked.counts} value={filter} onChange={setFilter} tournament /> : null}
              {track.dataUpdatedAt ? (
                <Text style={[styles.updated, { color: colors.textSubtle }]}>{tr('آخر تحديث {0}', [formatWhen(new Date(track.dataUpdatedAt).toISOString())])}</Text>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardTop}>
                <TeamLogo logoUrl={item.team?.logo_url} size={44} />
                <View style={styles.flex}>
                  <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{item.team?.name ?? '—'}</Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                    {[item.manager_name, item.responded_at ? tr('الرد {0}', [formatWhen(item.responded_at)]) : tr('أُرسلت {0}', [formatWhen(item.created_at)])]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <StateBadge state={item.state} tournament />
              </View>
              {item.state === 'accepted' ? (
                <Text style={[styles.reg, { color: colors.text }]}>{REG[item.registration.status] ?? item.registration.status}</Text>
              ) : null}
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
          ListEmptyComponent={
            track.isLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : track.isError ? (
              <ErrorState error={track.error} onRetry={() => void track.refetch()} />
            ) : (
              <EmptyState title={tr('لا توجد دعوات بعد')} description={tr('ابحث عن الفرق في مدينة وادعُها للمشاركة.')} />
            )
          }
        />
        <ConfirmationDialog
          visible={Boolean(cancelTarget)}
          title={tr('إلغاء الدعوة؟')}
          description={tr('لن يتمكن {0} من الرد على هذه الدعوة.', [cancelTarget?.team?.name ?? 'الفريق'])}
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

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <FlatList
        data={teams}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.gap}>
            {head}
            <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <MapPin size={18} color={colors.textMuted} />
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder={tournament?.location ? tr('المدينة، مثلاً {0}', [tournament.location]) : tr('المدينة')}
                placeholderTextColor={colors.textSubtle}
                textAlign="right"
                accessibilityLabel={tr('المدينة')}
                style={[styles.input, { color: colors.text, fontFamily: fontFamily.regular }]}
              />
            </View>
            <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Search size={18} color={colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={tr('اسم الفريق أو المسؤول')}
                placeholderTextColor={colors.textSubtle}
                textAlign="right"
                accessibilityLabel={tr('اسم الفريق أو المسؤول')}
                style={[styles.input, { color: colors.text, fontFamily: fontFamily.regular }]}
              />
            </View>
            <View style={styles.chips}>
              <Pressable
                onPress={() => setFavoritesOnly((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ selected: favoritesOnly }}
                style={[styles.chip, { backgroundColor: favoritesOnly ? colors.primary : colors.surface, borderColor: favoritesOnly ? colors.primary : colors.border }]}
              >
                <Star size={14} color={colors.charcoal} fill={favoritesOnly ? colors.charcoal : 'transparent'} />
                <Text style={[styles.chipText, { color: colors.charcoal }]}>{tr(tr('المفضلون'))}</Text>
              </Pressable>
              <Pressable
                onPress={() => setNotInvited((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ selected: notInvited }}
                style={[styles.chip, { backgroundColor: notInvited ? colors.charcoal : colors.surface, borderColor: notInvited ? colors.charcoal : colors.border }]}
              >
                <Text style={[styles.chipText, { color: notInvited ? colors.textOnDark : colors.text }]}>{tr(tr('لم تتم دعوتهم'))}</Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <PickRow
            logo
            title={item.name}
            subtitle={[item.manager_name, item.city].filter(Boolean).join(' · ')}
            image={item.logo_url}
            selected={selected.has(item.id)}
            disabledReason={item.can_invite ? null : item.reason}
            favorite={item.is_favorite}
            onToggle={() => toggle(item)}
            onFavorite={() => favorite.mutate({ id: item.id, on: !item.is_favorite })}
          />
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (discover.hasNextPage && !discover.isFetchingNextPage) void discover.fetchNextPage();
        }}
        ListEmptyComponent={
          !city.trim() ? (
            <EmptyState title={tr('ابدأ بالمدينة')} description={tr('اكتب اسم المدينة لعرض الفرق التي تقبل دعوات البطولات.')} />
          ) : discover.isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : discover.isError ? (
            <ErrorState error={discover.error} onRetry={() => void discover.refetch()} />
          ) : (
            <EmptyState title={tr('لا توجد فرق هنا')} description={tr('تظهر فقط الفرق التي يقبل مسؤولوها دعوات البطولات.')} />
          )
        }
        ListFooterComponent={discover.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
      />

      {selected.size > 0 ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Text style={[styles.footerText, { color: colors.text }]}>{tr('{0} فريق مختار', [selected.size])}</Text>
          <Button
            title={tr('متابعة')}
            onPress={() => {
              setComposeRun((n) => n + 1);
              setComposing(true);
            }}
            style={styles.footerBtn}
          />
        </View>
      ) : null}

      <ComposeSheet
        key={composeRun}
        visible={composing}
        onClose={() => setComposing(false)}
        heading={tr('مراجعة الدعوة')}
        summary={[
          tr('{0} فريق: {1}{2}', [selected.size, [...selected.values()].slice(0, 3).map((t) => t.name).join('، '), selected.size > 3 ? '…' : '']),
          tournament ? tournament.name : '',
          tr('القبول يعني الاهتمام فقط، والتسجيل الرسمي يبقى خطوة منفصلة.'),
        ].filter(Boolean)}
        placeholder={tr('يسر اللجنة المنظمة دعوتكم للمشاركة في البطولة. نرجو تأكيد اهتمامكم بالمشاركة.')}
        sending={send.isPending}
        onSend={onSend}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  gap: { gap: 10, marginBottom: 10 },
  flex: { flex: 1, gap: 2 },
  loader: { marginTop: 32 },
  h1: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'right' },
  sub: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'right' },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontFamily: fontFamily.extrabold },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, minHeight: 48 },
  input: { flex: 1, fontSize: 14, paddingVertical: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 40 },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },
  updated: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'right' },
  sep: { height: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  meta: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },
  reg: { fontSize: 12, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 13, fontFamily: fontFamily.extrabold },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingBottom: 20, borderTopWidth: 1 },
  footerText: { flex: 1, fontSize: 15, fontFamily: fontFamily.black, textAlign: 'right' },
  footerBtn: { minWidth: 140 },
});
