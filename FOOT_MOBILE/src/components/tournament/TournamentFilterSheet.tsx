import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Check, X } from '@/components/icons';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Modal } from '@/components/ui/Modal';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import {
  DATE_OPTIONS,
  DEFAULT_FILTERS,
  FORMAT_LABELS,
  STATUS_OPTIONS,
  type DateKey,
  type StatusKey,
  type TournamentFilters,
} from './tournamentData';
import { tr } from '@/i18n/tr';

interface Props {
  visible: boolean;
  /** the filters currently applied on the page */
  applied: TournamentFilters;
  /** cities/regions that exist in the data */
  locations: string[];
  /** formats that exist in the data, already labelled */
  formats: string[];
  onApply: (filters: TournamentFilters) => void;
  onClose: () => void;
}

// Choices are edited in a draft: nothing reaches the page until Apply, and Close discards the draft.
// The parent gives the sheet a new `key` on every open, so the draft starts from the applied filters.
export function TournamentFilterSheet({ visible, applied, locations, formats, onApply, onClose }: Props): React.JSX.Element {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<TournamentFilters>(applied);

  const setStatus = (status: StatusKey) => setDraft((d) => ({ ...d, status }));
  const setDate = (date: DateKey) => setDraft((d) => ({ ...d, date }));

  return (
    <Modal visible={visible} onClose={onClose} bottom>
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tr('إغلاق')} hitSlop={10} style={styles.closeBtn}>
            <X size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{tr(tr('الفلاتر'))}</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <Group title={tr('الحالة')}>
            {STATUS_OPTIONS.map((o) => (
              <Choice key={o.key} label={o.label} active={draft.status === o.key} onPress={() => setStatus(o.key)} />
            ))}
          </Group>

          {locations.length > 0 ? (
            <Group title={tr('المدينة')}>
              <Choice label={tr('كل المدن')} active={draft.location === null} onPress={() => setDraft((d) => ({ ...d, location: null }))} />
              {locations.map((city) => (
                <Choice
                  key={city}
                  label={city}
                  active={draft.location === city}
                  onPress={() => setDraft((d) => ({ ...d, location: city }))}
                />
              ))}
            </Group>
          ) : null}

          {formats.length > 0 ? (
            <Group title={tr('نوع المسابقة')}>
              <Choice label={tr('الكل')} active={draft.format === null} onPress={() => setDraft((d) => ({ ...d, format: null }))} />
              {formats.map((key) => (
                <Choice
                  key={key}
                  label={FORMAT_LABELS[key] ?? key}
                  active={draft.format === key}
                  onPress={() => setDraft((d) => ({ ...d, format: key }))}
                />
              ))}
            </Group>
          ) : null}

          <Group title={tr('تاريخ البداية')}>
            {DATE_OPTIONS.map((o) => (
              <Choice key={o.key} label={o.label} active={draft.date === o.key} onPress={() => setDate(o.key)} />
            ))}
          </Group>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={() => setDraft(DEFAULT_FILTERS)}
            accessibilityRole="button"
            style={[styles.clearBtn, { borderColor: colors.border }]}
          >
            <Text style={[styles.clearText, { color: colors.text }]}>{tr(tr('مسح الفلاتر'))}</Text>
          </Pressable>
          <Pressable
            onPress={() => onApply(draft)}
            accessibilityRole="button"
            style={[styles.applyBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.applyText, { color: colors.charcoal }]}>{tr(tr('تطبيق'))}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: colors.textMuted }]}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

// One chip for every choice: lime with a check when chosen, the soft grey otherwise.
function Choice({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.bgMuted, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {active ? <Check size={14} color={colors.charcoal} /> : null}
      <Text style={[styles.chipText, { color: active ? colors.charcoal : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontFamily: fontFamily.black },
  scroll: { maxHeight: 460 },
  scrollContent: { gap: 18, paddingBottom: 8 },
  group: { gap: 10 },
  groupTitle: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },
  footer: { flexDirection: 'row', gap: 10 },
  clearBtn: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clearText: { fontSize: 14, fontFamily: fontFamily.bold },
  applyBtn: { flex: 2, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  applyText: { fontSize: 15, fontFamily: fontFamily.extrabold },
});
