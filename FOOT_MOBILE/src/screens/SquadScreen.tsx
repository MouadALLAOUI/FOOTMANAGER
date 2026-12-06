import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { type SquadPlayer, useSquad } from '@/api/committeeMatch';
import { addSquadPlayer } from '@/api/committeeSquad';
import { useCommitteeAction } from '@/api/committeeTournaments';
import { getApiErrorMessage } from '@/api/errors';
import { ThemedArt } from '@/components/art/variants';
import { buzz } from '@/components/match/Alive';
import { PlayerSheet } from '@/components/tournament/PlayerSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CardGrid, TileCard } from '@/components/ui/TileCard';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { type Position, POSITIONS, type Slot, slotProblems } from '@/utils/squad';
import { asciiDigits } from '@/utils/tournamentForm';

/** Ready slots per position when the screen opens; filling the last one adds another. */
const READY: Record<Position, number> = { goalkeeper: 1, defender: 2, midfielder: 2, forward: 2 };

let made = 0;
const slot = (position: Position): Slot => ({ key: `slot-${++made}`, position, number: '', name: '' });
const fresh = () => POSITIONS.flatMap((position) => Array.from({ length: READY[position] }, () => slot(position)));

export default function SquadScreen(): React.JSX.Element {
  const { id, teamId, name } = useLocalSearchParams<{ id: string; teamId: string; name?: string }>();
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const query = useSquad(id, teamId);
  const [slots, setSlots] = useState(fresh);
  const [refused, setRefused] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<SquadPlayer | null>(null);
  // the keyboard's "next" walks number, name, then the following slot
  const inputs = useRef(new Map<string, ComponentRef<typeof TextInput> | null>());

  const players = query.data?.players ?? [];
  const listed = players.filter((p) => p.in_squad);
  const others = players.filter((p) => !p.in_squad);
  const unplaced = listed.filter((p) => !POSITIONS.includes(p.position as Position));
  const typed = slots.filter((s) => s.name.trim() || s.number);
  const problems = slotProblems(slots, players);
  const order = POSITIONS.flatMap((position) => slots.filter((s) => s.position === position));

  if (query.isLoading) return <Loading />;
  if (query.error) {
    return (
      <Screen>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const write = (target: Slot, field: 'name' | 'number', value: string) => {
    setRefused(({ [target.key]: _, ...rest }) => rest);
    setSlots((now) => {
      const next = now.map((s) => (s.key === target.key ? { ...s, [field]: field === 'number' ? asciiDigits(value) : value } : s));
      const same = next.filter((s) => s.position === target.position);
      return same[same.length - 1].key === target.key && value ? [...next, slot(target.position)] : next;
    });
  };

  // one at a time: only the single add keeps the position, and a refused player stays in its slot
  const save = () =>
    action.mutate(
      async () => {
        const failed: Record<string, string> = {};
        const saved = new Set<string>();
        for (const row of order.filter((s) => s.name.trim())) {
          try {
            const result = await addSquadPlayer(id, teamId, {
              name: row.name.trim(),
              number: row.number === '' ? null : Number(row.number),
              position: row.position,
            });
            if (result.created) saved.add(row.key);
            else failed[row.key] = result.message ?? t('committee.player.problem.sameName');
          } catch (error) {
            failed[row.key] = getApiErrorMessage(error, t('committee.failed'));
          }
        }
        return { failed, saved };
      },
      {
        onSuccess: (data) => {
          const { failed, saved } = data as { failed: Record<string, string>; saved: Set<string> };
          const left = Object.keys(failed).length;
          setRefused(failed);
          setSlots((now) => {
            const kept = now.filter((s) => !saved.has(s.key));
            // every position keeps at least one empty slot
            return [...kept, ...POSITIONS.filter((p) => !kept.some((s) => s.position === p)).map(slot)];
          });
          buzz(true);
          toast.show(`${t('committee.player.added')}: ${saved.size}`, left ? 'error' : 'success');
        },
        onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
      },
    );

  const field = [styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }];

  const player = (p: SquadPlayer) => (
    <TileCard
      key={p.id}
      columns={3}
      title={p.name}
      image={p.photo_thumbnail_url ?? p.photo_url}
      placeholder={<ThemedArt scene="noPhotoPlayer" width="100%" height="100%" />}
      corner={
        <View style={[styles.shirt, { backgroundColor: colors.charcoal }]}>
          <AppText variant="bodyBold" color={colors.primary}>
            {p.number ?? '-'}
          </AppText>
        </View>
      }
      onPress={() => setEditing(p)}
    />
  );

  const section = (title: string, count: number, children: ReactNode, key: string) => (
    <View key={key} style={styles.section}>
      <View style={styles.heading}>
        <AppText variant="h3" style={styles.flex} accessibilityRole="header">
          {title}
        </AppText>
        <View style={[styles.count, { backgroundColor: count ? colors.primary : colors.bgMuted }]}>
          <AppText variant="captionBold" color={count ? colors.textOnPrimary : colors.textMuted}>
            {count}
          </AppText>
        </View>
      </View>
      {children}
    </View>
  );

  return (
    <Screen padded={false}>
      <View style={[styles.top, { backgroundColor: colors.charcoal }]}>
        <AppText variant="h3" color={colors.textOnDark} numberOfLines={1} style={styles.flex}>
          {name}
        </AppText>
        <AppText variant="captionBold" color={colors.primary}>
          {`${t('committee.squad.count')}: ${query.data?.squad_count ?? 0}${query.data?.max ? ` / ${query.data.max}` : ''}`}
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {query.data?.warning ? <AppText variant="caption">{query.data.warning}</AppText> : null}

        {POSITIONS.map((position) => {
          const here = listed.filter((p) => p.position === position);
          return section(
            t(`committee.position.${position}`),
            here.length,
            <>
              {here.length > 0 ? <CardGrid>{here.map(player)}</CardGrid> : null}
              {slots
                .filter((s) => s.position === position)
                .map((s) => {
                  const next = order[order.findIndex((o) => o.key === s.key) + 1];
                  const problem = refused[s.key] ?? (problems.has(s.key) ? t(`committee.player.problem.${problems.get(s.key)}`) : null);
                  return (
                    <View key={s.key}>
                      <View style={styles.slot}>
                        <TextInput
                          ref={(node) => void inputs.current.set(`${s.key}:number`, node)}
                          value={s.number}
                          onChangeText={(v) => write(s, 'number', v)}
                          keyboardType="number-pad"
                          maxLength={2}
                          placeholder="#"
                          placeholderTextColor={colors.textSubtle}
                          accessibilityLabel={`${t('committee.player.number')} - ${t(`committee.position.${position}`)}`}
                          returnKeyType="next"
                          submitBehavior="submit"
                          onSubmitEditing={() => inputs.current.get(`${s.key}:name`)?.focus()}
                          style={[field, styles.numberInput]}
                        />
                        <TextInput
                          ref={(node) => void inputs.current.set(`${s.key}:name`, node)}
                          value={s.name}
                          onChangeText={(v) => write(s, 'name', v)}
                          maxLength={120}
                          placeholder={t('committee.player.name')}
                          placeholderTextColor={colors.textSubtle}
                          accessibilityLabel={`${t('committee.player.name')} - ${t(`committee.position.${position}`)}`}
                          returnKeyType="next"
                          submitBehavior="submit"
                          onSubmitEditing={() => next && inputs.current.get(`${next.key}:number`)?.focus()}
                          style={[field, styles.flex, styles.nameInput]}
                        />
                      </View>
                      {problem ? (
                        <AppText variant="caption" color={colors.danger}>
                          {problem}
                        </AppText>
                      ) : null}
                    </View>
                  );
                })}
            </>,
            position,
          );
        })}

        {unplaced.length > 0 ? section(t('committee.position.none'), unplaced.length, <CardGrid>{unplaced.map(player)}</CardGrid>, 'none') : null}
        {others.length > 0 ? section(t('committee.squad.others'), others.length, <CardGrid>{others.map(player)}</CardGrid>, 'others') : null}
      </ScrollView>

      {typed.length > 0 ? (
        <View style={[styles.bar, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
          <Button
            title={`${t('committee.player.save')} (${typed.length})`}
            disabled={problems.size > 0}
            loading={action.isPending}
            onPress={save}
            fullWidth
          />
        </View>
      ) : null}

      <PlayerSheet id={id} teamId={teamId} player={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, margin: spacing.sm, marginBottom: 0, padding: spacing.md, borderRadius: radius.lg },
  content: { padding: spacing.sm, paddingBottom: spacing['3xl'], gap: spacing.md },
  section: { gap: spacing.xs },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  count: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs },
  shirt: { minWidth: 32, height: 32, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs },
  slot: { flexDirection: 'row', gap: spacing.xs },
  input: { height: 48, borderWidth: 1, borderRadius: radius.md, fontFamily: fontFamily.semibold, fontSize: 16 },
  numberInput: { width: 56, textAlign: 'center' },
  nameInput: { minWidth: 0, paddingHorizontal: spacing.md, textAlign: 'right' },
  bar: { padding: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
