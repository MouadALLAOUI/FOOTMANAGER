import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Check, Lock, type LucideIcon } from '@/components/icons';
import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { isoDate, type Reservation } from '@/utils/bookingSlots';

// Keeps "15:00 - 16:00" in clock order inside right-to-left text.
export const ltr = (text: string): string => `⁦${text}⁩`;

export function SectionTitle({ icon: Icon, title }: { icon: LucideIcon; title: string }): React.JSX.Element {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.titleRow}>
      <Icon size={20} color={isDark ? colors.primary : colors.text} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

export function DateStrip({ days, value, onChange }: { days: Date[]; value: string; onChange: (date: string) => void }): React.JSX.Element {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const language = locale === 'ar' ? 'ar-MA' : locale;
  const today = isoDate(new Date());
  const next = new Date();
  next.setDate(next.getDate() + 1);
  const tomorrow = isoDate(next);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {days.map((day) => {
        const iso = isoDate(day);
        const selected = iso === value;
        const color = selected ? colors.textOnPrimary : colors.text;
        const name =
          iso === today ? t('pitch.today') : iso === tomorrow ? t('pitch.tomorrow') : day.toLocaleDateString(language, { weekday: 'long' });
        return (
          <Pressable
            key={iso}
            onPress={() => onChange(iso)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.day, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}
          >
            <Text style={[styles.dayText, { color }]} numberOfLines={1}>{name}</Text>
            <Text style={[styles.dayNumber, { color }]}>{day.getDate()}</Text>
            <Text style={[styles.dayText, { color }]} numberOfLines={1}>{day.toLocaleDateString(language, { month: 'long' })}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

interface SlotGridProps {
  starts: string[];
  value: string | null;
  onChange: (start: string) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  emptyText: string;
}

export function SlotGrid({ starts, value, onChange, loading, failed, onRetry, emptyText }: SlotGridProps): React.JSX.Element {
  const { colors } = useTheme();
  const { t } = useI18n();

  if (loading) return <ActivityIndicator color={colors.textMuted} style={styles.state} />;
  if (failed) {
    return (
      <Pressable onPress={onRetry} accessibilityRole="button" style={styles.state}>
        <Text style={[styles.note, { color: colors.danger }]}>{t('pitch.slotsFailed')}</Text>
        <Text style={[styles.link, { color: colors.text }]}>{t('pitch.retry')}</Text>
      </Pressable>
    );
  }
  if (starts.length === 0) return <Text style={[styles.note, styles.state, { color: colors.textMuted }]}>{emptyText}</Text>;

  return (
    <View style={styles.grid}>
      {starts.map((start) => {
        const selected = start === value;
        return (
          <Pressable
            key={start}
            onPress={() => onChange(start)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.slot, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}
          >
            <Text style={[styles.slotText, { color: selected ? colors.textOnPrimary : colors.text }]}>{start}</Text>
            {selected ? <Check size={16} color={colors.textOnPrimary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function ReservationList({ items }: { items: Reservation[] }): React.JSX.Element {
  const { colors } = useTheme();
  const { t } = useI18n();

  if (items.length === 0) return <Text style={[styles.note, { color: colors.textMuted }]}>{t('pitch.noReservations')}</Text>;

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item.start} style={[styles.reservation, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.reservationInfo}>
            <Text style={[styles.time, { color: colors.text }]}>{ltr(`${item.start} - ${item.end}`)}</Text>
            {item.team ? <Text style={[styles.note, { color: colors.textMuted }]}>{item.team}</Text> : null}
          </View>
          <View style={[styles.badge, { borderColor: colors.danger }]}>
            <Lock size={14} color={colors.danger} />
            <Text style={[styles.badgeText, { color: colors.danger }]}>{t('pitch.booked')}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontFamily: fontFamily.bold },
  strip: { flexDirection: 'row', gap: 8 },
  day: { width: 72, minHeight: 84, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dayText: { fontSize: 12, fontFamily: fontFamily.semibold },
  dayNumber: { fontSize: 20, fontFamily: fontFamily.black },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Three per row at 360dp and wider.
  slot: { width: '31.4%', minHeight: 48, borderWidth: 1, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  slotText: { fontSize: 16, fontFamily: fontFamily.bold },
  state: { minHeight: 56, justifyContent: 'center', alignItems: 'center' },
  note: { fontSize: 13, lineHeight: 20, fontFamily: fontFamily.semibold },
  link: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  list: { gap: 8 },
  reservation: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 12 },
  reservationInfo: { flex: 1, alignItems: 'flex-start' },
  time: { fontSize: 15, fontFamily: fontFamily.bold },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontFamily: fontFamily.bold },
});
