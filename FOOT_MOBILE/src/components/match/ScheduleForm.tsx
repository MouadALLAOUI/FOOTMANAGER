import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { matchApi, type Terrain, useTerrains } from '@/api/committeeMatch';
import { useCommitteeAction } from '@/api/committeeTournaments';
import { getApiErrorMessage, isApiError } from '@/api/errors';
import { DateStrip, SectionTitle, SlotGrid } from '@/components/booking/PitchBooking';
import { CalendarDays, Check, Clock, MapPin } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { stripDays, weekLater } from '@/utils/schedule';
import { asciiDigits, isDate } from '@/utils/tournamentForm';

const HOURS = ['10:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];

/** One pitch: its name, whether it is free at the chosen time, and the tick when picked. */
function Pitch({
  terrain,
  selected,
  own,
  onPress,
}: {
  terrain: Terrain;
  selected: boolean;
  /** this match already holds it, so "busy" would be about itself */
  own: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const busy = !own && terrain.slot_available === false;
  const state = t(own ? 'committee.schedule.current' : busy ? 'committee.match.busy' : 'committee.schedule.free');
  const place = [terrain.city, terrain.type].filter(Boolean).join(' - ');

  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityState={{ selected }}
      accessibilityLabel={[terrain.name, place, state].filter(Boolean).join(' ')}
      onPress={() => {
        buzz();
        onPress();
      }}
      style={[styles.pitch, { backgroundColor: colors.surface, borderColor: selected ? colors.primary : colors.border }]}
    >
      <View style={[styles.tick, { backgroundColor: selected ? colors.primary : 'transparent', borderColor: selected ? colors.primary : colors.border }]}>
        {selected ? <Check size={16} color={colors.textOnPrimary} strokeWidth={3} /> : null}
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyBold">{terrain.name}</AppText>
        {place ? (
          <AppText variant="caption" muted>
            {place}
          </AppText>
        ) : null}
      </View>
      <AppText variant="captionBold" color={busy ? colors.danger : colors.textMuted}>
        {state}
      </AppText>
    </Pressable>
  );
}

/**
 * A match's day, hour and pitch, chosen by tapping. The server warns about clashes; the committee decides.
 * With `scroll` the save button stays pinned under the fields.
 */
export function ScheduleForm({
  tournamentId,
  fixtureId,
  scheduledAt,
  stadiumId: currentStadium,
  defaultDate,
  scroll,
  children,
  onSaved,
}: {
  tournamentId: string;
  fixtureId: string;
  scheduledAt?: string | null;
  stadiumId?: number | null;
  defaultDate?: string | null;
  scroll?: boolean;
  children?: ReactNode;
  onSaved?: () => void;
}): React.JSX.Element {
  const { t, formatDate } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const [initialDate = '', initialTime = ''] = (scheduledAt ?? '').split(/[ T]/);
  const [date, setDate] = useState(initialDate || (defaultDate ?? '').slice(0, 10));
  const [time, setTime] = useState(initialTime.slice(0, 5));
  const [picked, setPicked] = useState<number | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  // typing is only for what the strip and the grid do not offer
  const [typing, setTyping] = useState(() => !!initialTime && !HOURS.includes(initialTime.slice(0, 5)));
  const [days] = useState(() => stripDays(date, defaultDate, new Date()));

  const day = asciiDigits(date.trim());
  const hour = asciiDigits(time.trim());
  const valid = isDate(day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(hour);
  const terrains = useTerrains(tournamentId, day, hour, valid);
  const list = terrains.data?.data.terrains ?? [];
  const stadiumId = picked ?? currentStadium ?? null;
  const unchanged = day === initialDate && hour === initialTime.slice(0, 5);

  const save = (override: boolean) =>
    action.mutate(
      () =>
        matchApi.schedule(tournamentId, fixtureId, {
          scheduled_at: `${day} ${hour}:00`,
          stadium_id: stadiumId ?? undefined,
          override_warnings: override || undefined,
        }),
      {
        onSuccess: (data) => {
          buzz(true);
          toast.show((data as { message?: string }).message ?? t('committee.done'), 'success');
          onSaved?.();
        },
        onError: (error) => {
          const needsOverride = isApiError(error) && !!(error.data as { requires_override?: boolean } | null)?.requires_override;
          if (needsOverride && !override) setWarning(getApiErrorMessage(error));
          else toast.show(getApiErrorMessage(error, t('committee.failed')), 'error');
        },
      },
    );

  const fields = (
    <>
      {children}
      <SectionTitle icon={CalendarDays} title={t('committee.match.date')} />
      <DateStrip days={days} value={day} onChange={setDate} />
      {initialDate ? <Button title={t('committee.match.nextWeek')} variant="ghost" onPress={() => setDate(weekLater(initialDate))} /> : null}

      <SectionTitle icon={Clock} title={t('committee.match.time')} />
      <SlotGrid starts={HOURS} value={hour} onChange={setTime} loading={false} failed={false} onRetry={() => {}} emptyText="" />

      {typing ? (
        <View style={styles.row}>
          <Input label={t('committee.match.date')} value={date} onChangeText={setDate} placeholder="2026-01-31" containerStyle={styles.flex} />
          <Input label={t('committee.match.time')} value={time} onChangeText={setTime} placeholder="18:30" containerStyle={styles.flex} />
        </View>
      ) : (
        <Button title={t('committee.schedule.other')} variant="ghost" onPress={() => setTyping(true)} />
      )}

      {list.length > 0 ? (
        <>
          <SectionTitle icon={MapPin} title={t('committee.match.stadium')} />
          <View style={styles.pitches} accessibilityRole="radiogroup">
            {list.map((terrain) => (
              <Pitch
                key={terrain.id}
                terrain={terrain}
                selected={terrain.id === stadiumId}
                own={unchanged && terrain.id === currentStadium}
                onPress={() => setPicked(terrain.id)}
              />
            ))}
          </View>
        </>
      ) : null}
    </>
  );

  const footer = (
    <View style={[styles.footer, scroll && [styles.pinned, { borderTopColor: colors.border }]]}>
      <AppText variant="bodyBold" align="center">
        {valid
          ? [formatDate(`${day}T${hour}`, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), list.find((s) => s.id === stadiumId)?.name]
              .filter(Boolean)
              .join(' - ')
          : t('committee.schedule.pick')}
      </AppText>
      <Button title={t('committee.match.saveSchedule')} disabled={!valid} loading={action.isPending} onPress={() => save(false)} fullWidth />
    </View>
  );

  return (
    <View style={scroll ? styles.shrink : styles.block}>
      {scroll ? (
        <ScrollView style={styles.shrink} contentContainerStyle={styles.scrolled} keyboardShouldPersistTaps="handled">
          {fields}
        </ScrollView>
      ) : (
        fields
      )}
      {footer}
      <ConfirmationDialog
        visible={!!warning}
        title={t('committee.match.override')}
        description={warning ?? ''}
        confirmLabel={t('committee.match.override')}
        cancelLabel={t('common.cancel', 'إلغاء')}
        onConfirm={() => {
          setWarning(null);
          save(true);
        }}
        onCancel={() => setWarning(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  shrink: { flexShrink: 1 },
  scrolled: { gap: spacing.md, padding: spacing.md },
  footer: { gap: spacing.sm },
  pinned: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  pitches: { gap: spacing.sm },
  pitch: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, borderWidth: 2, borderRadius: radius.md, padding: spacing.sm },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
