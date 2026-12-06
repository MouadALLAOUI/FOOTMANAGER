import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getApiErrorMessage } from '@/api/errors';
import {
  useDiscoverPlayers,
  useInvitableMatches,
  useSendPlayerInvitations,
  useTogglePlayerFavorite,
  type DiscoveredPlayer,
  type InvitationMatch,
} from '@/api/invitations';
import { CalendarDays, MapPin, Search, Star } from '@/components/icons';
import { ComposeSheet, formatWhen, PickRow, POSITION_LABEL, useDebounced } from '@/components/invitations/parts';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

const POSITIONS = ['goalkeeper', 'defender', 'midfielder', 'forward'] as const;

function matchLine(m: InvitationMatch): string {
  return [formatWhen(m.match_datetime), m.stadium?.name, m.player_format].filter(Boolean).join(' · ');
}

/** Step 1 when no match was given: pick one of the team's open matches. */
function MatchPicker({ onPick }: { onPick: (m: InvitationMatch) => void }): React.JSX.Element {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useInvitableMatches();
  const matches = data?.data ?? [];

  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (matches.length === 0) {
    return (
      <EmptyState
        title={tr('لا توجد مباراة مفتوحة')}
        description={tr('الدعوة مرتبطة بمباراة. أنشئ مباراة أولاً ثم ادعُ اللاعبين إليها.')}
        actionLabel={tr('إنشاء مباراة')}
        onAction={() => router.push('/(manager)/matches/create' as never)}
      />
    );
  }

  return (
    <View style={styles.gap}>
      <Text style={[styles.h1, { color: colors.text }]}>{tr(tr('اختر المباراة'))}</Text>
      {matches.map((m) => (
        <Pressable
          key={m.id}
          onPress={() => onPick(m)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.matchCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
        >
          <View style={[styles.matchIcon, { backgroundColor: colors.primary }]}>
            <CalendarDays size={18} color={colors.charcoal} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.matchTitle, { color: colors.text }]}>{m.team?.name ?? tr('مباراة')}</Text>
            <Text style={[styles.matchSub, { color: colors.textMuted }]} numberOfLines={1}>{matchLine(m)}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

export default function CallUpScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ matchId?: string }>();
  const initialMatchId = params.matchId ? Number(params.matchId) : null;

  const [matchId, setMatchId] = useState<number | null>(initialMatchId);
  const [pickedMatch, setMatchInfo] = useState<InvitationMatch | null>(null);
  const openMatches = useInvitableMatches();
  const matchInfo = pickedMatch ?? openMatches.data?.data.find((m) => m.id === matchId) ?? null;
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [position, setPosition] = useState<string | undefined>();
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selected, setSelected] = useState<Map<number, DiscoveredPlayer>>(new Map());
  const [composeRun, setComposeRun] = useState(0);
  const [composing, setComposing] = useState(false);

  const typedSearch = useDebounced(search.trim());
  const typedCity = useDebounced(city.trim());
  const query = useMemo(
    () => (matchId ? { match_request_id: matchId, city: typedCity || undefined, position, search: typedSearch || undefined, favorites: favoritesOnly } : null),
    [matchId, typedCity, position, typedSearch, favoritesOnly],
  );
  const discover = useDiscoverPlayers(query);
  const send = useSendPlayerInvitations();
  const favorite = useTogglePlayerFavorite();

  const players = useMemo(() => (discover.data?.pages ?? []).flatMap((p) => p.data), [discover.data]);
  const searchedCity = discover.data?.pages[0]?.meta.city ?? null;
  const eligible = players.filter((p) => p.can_invite);
  const needed = matchInfo?.players_remaining ?? matchInfo?.players_needed ?? null;

  if (!matchId) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        <FlatList
          data={[]}
          renderItem={() => null}
          ListHeaderComponent={<MatchPicker onPick={(m) => { setMatchInfo(m); setMatchId(m.id); }} />}
          contentContainerStyle={styles.content}
        />
      </View>
    );
  }

  const toggle = (p: DiscoveredPlayer) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(p.id)) next.delete(p.id);
      else next.set(p.id, p);
      return next;
    });

  const selectAllEligible = () =>
    setSelected((prev) => {
      const next = new Map(prev);
      eligible.forEach((p) => next.set(p.id, p));
      return next;
    });

  const onSend = (note: string) => {
    send.mutate(
      { match_request_id: matchId, player_ids: [...selected.keys()], message: note || null },
      {
        onSuccess: (res) => {
          const sent = res.data.sent.length;
          const skipped = Object.keys(res.data.skipped).length;
          toast.show(skipped > 0 ? tr('أُرسلت {0} دعوة، وتعذّر {1}', [sent, skipped]) : tr('أُرسلت {0} دعوة', [sent]), 'success');
          setComposing(false);
          setSelected(new Map());
          router.replace({ pathname: '/(manager)/invitations/match/[id]', params: { id: String(matchId) } } as never);
        },
        onError: (err) => toast.show(getApiErrorMessage(err, tr('تعذّر إرسال الدعوات')), 'error'),
      },
    );
  };

  const header = (
    <View style={styles.gap}>
      <Text style={[styles.h1, { color: colors.text }]}>{tr(tr('دعوة لاعبين'))}</Text>
      {matchInfo ? (
        <Text style={[styles.matchSub, { color: colors.textMuted }]}>{matchLine(matchInfo)}</Text>
      ) : null}
      {needed ? (
        <Text style={[styles.need, { color: colors.text }]}>
          {tr('المطلوب {0} · المختار {1}', [needed, selected.size])}
        </Text>
      ) : null}

      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={tr('ابحث باسم اللاعب')}
          placeholderTextColor={colors.textSubtle}
          textAlign="right"
          accessibilityLabel={tr('ابحث باسم اللاعب')}
          style={[styles.searchInput, { color: colors.text, fontFamily: fontFamily.regular }]}
        />
      </View>
      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MapPin size={18} color={colors.textMuted} />
        <TextInput
          value={city}
          onChangeText={setCity}
          placeholder={searchedCity ? tr('المدينة: {0}', [searchedCity]) : tr('المدينة')}
          placeholderTextColor={colors.textSubtle}
          textAlign="right"
          accessibilityLabel={tr('المدينة')}
          style={[styles.searchInput, { color: colors.text, fontFamily: fontFamily.regular }]}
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
        {POSITIONS.map((p) => {
          const active = position === p;
          return (
            <Pressable
              key={p}
              onPress={() => setPosition(active ? undefined : p)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, { backgroundColor: active ? colors.charcoal : colors.surface, borderColor: active ? colors.charcoal : colors.border }]}
            >
              <Text style={[styles.chipText, { color: active ? colors.textOnDark : colors.text }]}>{POSITION_LABEL[p]}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.rowBetween}>
        <Text style={[styles.count, { color: colors.textMuted }]}>
          {discover.data ? tr('{0} لاعب', [discover.data.pages[0]?.meta.total ?? 0]) : ''}
        </Text>
        {eligible.length > 0 ? (
          <Pressable onPress={selectAllEligible} accessibilityRole="button" style={styles.textBtn}>
            <Text style={[styles.textBtnLabel, { color: colors.text }]}>{tr(tr('اختيار المتاحين'))}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <FlatList
        data={players}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        renderItem={({ item }) => (
          <PickRow
            title={item.name ?? '—'}
            subtitle={[item.position ? POSITION_LABEL[item.position] ?? item.position : null, item.city].filter(Boolean).join(' · ')}
            image={item.photo_url}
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
          discover.isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : discover.isError ? (
            <ErrorState error={discover.error} onRetry={() => void discover.refetch()} />
          ) : (
            <EmptyState
              title={favoritesOnly ? tr('لا يوجد مفضلون هنا') : tr('لا يوجد لاعبون متاحون')}
              description={tr('يظهر فقط اللاعبون الذين يقبلون الدعوات في هذه المدينة.')}
            />
          )
        }
        ListFooterComponent={discover.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
      />

      {selected.size > 0 ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Text style={[styles.footerText, { color: colors.text }]}>{tr('{0} مختار', [selected.size])}</Text>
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
          tr('{0} لاعب: {1}{2}', [selected.size, [...selected.values()].slice(0, 3).map((p) => p.name).join('، '), selected.size > 3 ? '…' : '']),
          matchInfo ? matchLine(matchInfo) : '',
        ].filter(Boolean)}
        placeholder={tr('مرحبا، نحتاج إلى مشاركتك معنا في المباراة القادمة. المرجو تأكيد الحضور.')}
        sending={send.isPending}
        onSend={onSend}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 10 },
  gap: { gap: 10, marginBottom: 6 },
  flex: { flex: 1 },
  loader: { marginTop: 32 },
  h1: { fontSize: 20, fontFamily: fontFamily.black, textAlign: 'right' },
  need: { fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right' },

  matchCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14, minHeight: 64 },
  matchIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  matchTitle: { fontSize: 15, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  matchSub: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },

  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, minHeight: 48 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 40 },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },

  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontSize: 12, fontFamily: fontFamily.bold },
  textBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  textBtnLabel: { fontSize: 13, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  sep: { height: 8 },

  footer: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
  },
  footerText: { flex: 1, fontSize: 15, fontFamily: fontFamily.black, textAlign: 'right' },
  footerBtn: { minWidth: 140 },
});
