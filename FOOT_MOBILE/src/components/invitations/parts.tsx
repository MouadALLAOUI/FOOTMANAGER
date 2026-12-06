import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { InvitationState, StateCounts } from '@/api/invitations';
import { Check, Star } from '@/components/icons';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Modal } from '@/components/ui/Modal';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

export const NOTE_MAX = 500;

/** Wait until typing pauses before searching, so each keystroke is not a request. */
export function useDebounced<T>(value: T, ms = 400): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

const STATE_LABEL: Record<InvitationState, string> = {
  sent: 'بانتظار الرد',
  viewed: 'تمت المشاهدة',
  accepted: 'مقبولة',
  declined: 'اعتذر',
  expired: 'منتهية',
  cancelled: 'ملغاة',
};

export const POSITION_LABEL: Record<string, string> = {
  goalkeeper: 'حارس',
  defender: 'مدافع',
  midfielder: 'وسط',
  forward: 'مهاجم',
};

export function stateLabel(state: InvitationState, tournament = false): string {
  if (tournament && state === 'accepted') return tr('مهتم بالمشاركة');
  return STATE_LABEL[state];
}

/** Status pill: lime for a positive answer, charcoal for waiting, muted for closed states. */
export function StateBadge({ state, tournament }: { state: InvitationState; tournament?: boolean }): React.JSX.Element {
  const { colors } = useTheme();
  const tone =
    state === 'accepted'
      ? { bg: colors.primary, fg: colors.charcoal }
      : state === 'sent' || state === 'viewed'
        ? { bg: colors.charcoal, fg: colors.textOnDark }
        : state === 'declined'
          ? { bg: colors.danger, fg: '#FFFFFF' }
          : { bg: colors.bgMuted, fg: colors.textMuted };
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.badgeText, { color: tone.fg }]}>{stateLabel(state, tournament)}</Text>
    </View>
  );
}

/** Day and time in local time, without Intl. */
export function formatWhen(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface PickRowProps {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  logo?: boolean;
  selected: boolean;
  disabledReason?: string | null;
  favorite?: boolean;
  onToggle: () => void;
  onFavorite?: () => void;
}

/** A person or team to pick: whole row toggles selection; the star only stars. */
export function PickRow({ title, subtitle, image, logo, selected, disabledReason, favorite, onToggle, onFavorite }: PickRowProps): React.JSX.Element {
  const { colors } = useTheme();
  const disabled = Boolean(disabledReason);
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: selected ? colors.primaryMuted : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: disabled ? 0.6 : pressed ? 0.9 : 1,
        },
      ]}
    >
      {logo ? <TeamLogo logoUrl={image} size={44} /> : <Avatar uri={image ?? undefined} name={title} size="md" />}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>{title}</Text>
        {disabledReason ? (
          <Text style={[styles.rowSub, { color: colors.danger }]} numberOfLines={1}>{disabledReason}</Text>
        ) : subtitle ? (
          <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      {onFavorite ? (
        <Pressable
          onPress={onFavorite}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={favorite ? tr('إزالة من المفضلة') : tr('إضافة إلى المفضلة')}
          style={styles.iconHit}
        >
          <Star size={20} color={favorite ? colors.charcoal : colors.textSubtle} fill={favorite ? colors.primary : 'transparent'} />
        </Pressable>
      ) : null}
      <View
        style={[
          styles.check,
          { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : 'transparent' },
        ]}
      >
        {selected ? <Check size={16} color={colors.charcoal} /> : null}
      </View>
    </Pressable>
  );
}

/** Chips that filter a tracking list by state, with their counts. */
export function CountChips({
  counts,
  value,
  onChange,
  tournament,
}: {
  counts: StateCounts;
  value: InvitationState | 'all';
  onChange: (v: InvitationState | 'all') => void;
  tournament?: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  const items: { key: InvitationState | 'all'; label: string; n: number }[] = [
    { key: 'all', label: tr('الكل'), n: counts.total },
    { key: 'sent', label: stateLabel('sent'), n: counts.sent + counts.viewed },
    { key: 'accepted', label: stateLabel('accepted', tournament), n: counts.accepted },
    { key: 'declined', label: stateLabel('declined'), n: counts.declined },
    { key: 'expired', label: stateLabel('expired'), n: counts.expired },
    { key: 'cancelled', label: stateLabel('cancelled'), n: counts.cancelled },
  ];
  return (
    <View style={styles.chips}>
      {items.map((it) => {
        const active = value === it.key;
        return (
          <Pressable
            key={it.key}
            onPress={() => onChange(it.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, { backgroundColor: active ? colors.charcoal : colors.surface, borderColor: active ? colors.charcoal : colors.border }]}
          >
            <Text style={[styles.chipText, { color: active ? colors.textOnDark : colors.text }]}>{it.label}</Text>
            <View style={[styles.chipCount, { backgroundColor: active ? colors.primary : colors.bgMuted }]}>
              <Text style={[styles.chipCountText, { color: colors.charcoal }]}>{it.n}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bottom sheet: who is invited, an optional private note, then the explicit send. */
export function ComposeSheet({
  visible,
  onClose,
  heading,
  summary,
  placeholder,
  sending,
  onSend,
}: {
  visible: boolean;
  onClose: () => void;
  heading: string;
  summary: string[];
  placeholder: string;
  sending: boolean;
  onSend: (note: string) => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  const [note, setNote] = useState('');
  return (
    <Modal visible={visible} onClose={onClose} title={heading} bottom>
      <View style={styles.sheet}>
        {summary.map((line) => (
          <Text key={line} style={[styles.summary, { color: colors.text }]}>{line}</Text>
        ))}
        <Text style={[styles.noteLabel, { color: colors.textMuted }]}>{tr(tr('ملاحظة خاصة (اختياري)'))}</Text>
        <TextInput
          value={note}
          onChangeText={(v) => setNote(v.slice(0, NOTE_MAX))}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          multiline
          textAlign="right"
          textAlignVertical="top"
          accessibilityLabel={tr('ملاحظة الدعوة')}
          style={[styles.note, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgMuted, fontFamily: fontFamily.regular }]}
        />
        <Text style={[styles.counter, { color: colors.textSubtle }]}>{note.length} / {NOTE_MAX}</Text>
        <Button title={tr('إرسال الدعوات')} onPress={() => onSend(note.trim())} loading={sending} disabled={sending} fullWidth />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontFamily: fontFamily.extrabold },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 16, padding: 10, minHeight: 64 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },
  rowSub: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },
  iconHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingStart: 12, paddingEnd: 6, minHeight: 36 },
  chipText: { fontSize: 12, fontFamily: fontFamily.bold },
  chipCount: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  chipCountText: { fontSize: 11, fontFamily: fontFamily.black },

  sheet: { gap: 10 },
  summary: { fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  noteLabel: { fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right', marginTop: 6 },
  note: { minHeight: 110, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14, writingDirection: 'rtl' },
  counter: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'left' },
});
