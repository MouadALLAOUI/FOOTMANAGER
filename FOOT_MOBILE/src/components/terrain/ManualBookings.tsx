import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Trash2 } from '@/components/icons';

import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

// Stored under 'owner.manualBookings'; (terrain)/_layout reads the same shape.
export interface ManualBooking {
  date: string;
  start_time: string;
  end_time: string;
  customer_name: string;
  customer_phone: string;
}

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
const DURATIONS = [60, 90, 120];

const minutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (total: number): string =>
  `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
// An end at or before the start means the booking runs past midnight.
const endMinutes = (b: { start_time: string; end_time: string }): number =>
  minutes(b.end_time) <= minutes(b.start_time) ? minutes(b.end_time) + 1440 : minutes(b.end_time);

function nextDays(count: number): { date: string; value: Date }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { date, value: d };
  });
}

function Chips<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
          >
            <Text style={[styles.chipText, { color: active ? colors.textOnPrimary : colors.text }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ManualBookings({ bookings, onChange }: {
  bookings: ManualBooking[];
  onChange: (next: ManualBooking[]) => void;
}): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const [days] = useState(() => nextDays(10));
  const [date, setDate] = useState(days[0].date);
  const [start, setStart] = useState('19:00');
  const [duration, setDuration] = useState(60);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const add = () => {
    const from = minutes(start);
    const clash = bookings.some((b) => b.date === date && from < endMinutes(b) && from + duration > minutes(b.start_time));
    if (clash) return setError(t('terrain.bookingClash'));
    setError('');
    onChange([
      ...bookings,
      { date, start_time: start, end_time: clock(from + duration), customer_name: name.trim(), customer_phone: phone.trim() },
    ]);
    setName('');
    setPhone('');
  };

  return (
    <View style={styles.box}>
      <Text style={[styles.heading, { color: colors.text }]}>{t('terrain.bookingsTitle')}</Text>
      <Text style={[styles.help, { color: colors.textMuted }]}>{t('terrain.bookingsHelp')}</Text>

      <Chips
        value={date}
        onChange={setDate}
        options={days.map((d) => ({ value: d.date, label: formatDate(d.value, { weekday: 'short', day: 'numeric', month: 'short' }) }))}
      />
      <Chips value={start} onChange={setStart} options={HOURS.map((h) => ({ value: h, label: h }))} />
      <Chips value={duration} onChange={setDuration} options={DURATIONS.map((m) => ({ value: m, label: `${m} ${t('terrain.minutes')}` }))} />
      <Input label={t('terrain.customerName')} value={name} onChangeText={setName} />
      <Input label={t('terrain.customerPhone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={error} />
      <Button title={t('terrain.addBooking')} onPress={add} variant="outline" fullWidth />

      {bookings.map((b, index) => (
        <View key={`${b.date}-${b.start_time}`} style={[styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={styles.rowText}>
            <Text style={[styles.chipText, { color: colors.text }]}>{`${b.date}  ${b.start_time} - ${b.end_time}`}</Text>
            {b.customer_name || b.customer_phone ? (
              <Text style={[styles.help, { color: colors.textMuted }]}>{[b.customer_name, b.customer_phone].filter(Boolean).join('  ')}</Text>
            ) : null}
          </View>
          <Pressable
            onPress={() => onChange(bookings.filter((_, i) => i !== index))}
            accessibilityRole="button"
            accessibilityLabel={t('terrain.remove')}
            style={styles.remove}
          >
            <Trash2 size={18} color={colors.danger} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  heading: { fontSize: 16, fontFamily: fontFamily.bold },
  help: { fontSize: 12, lineHeight: 18, fontFamily: fontFamily.regular },
  chips: { gap: 8 },
  chip: { minHeight: 44, minWidth: 64, paddingHorizontal: 12, borderWidth: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingStart: 12 },
  rowText: { flex: 1, paddingVertical: 8 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
