import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronLeft } from '@/components/icons';
import { TournamentCover } from '@/components/art/variants';
import { CairoText as Text } from '@/components/ui/CairoText';
import type { PublicTournamentItem } from '@/api/publicTournaments';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { formatDay, isRegistrationOpen, registrationLabel, teamsLine } from './tournamentData';

/** A tournament in a list: lime identity strip, its own picture and official logo, status, the essentials. */
export function TournamentCard({ t, onPress }: { t: PublicTournamentItem; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  const label = registrationLabel(t);
  const active = t.status === 'in_progress' || isRegistrationOpen(t);
  const lines = [t.location, t.start_date ? formatDay(t.start_date) : null, teamsLine(t)].filter(
    (line): line is string => !!line,
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.name}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.94 : 1 },
      ]}
    >
      <View style={[styles.accent, { backgroundColor: colors.primary }]} />
      <View style={[styles.thumb, { backgroundColor: colors.primaryMuted }]}>
        <TournamentCover id={t.id} cover={t.cover_url} logo={t.logo_url} />
      </View>
      <View style={styles.body}>
        {label ? (
          <View style={[styles.badge, { backgroundColor: active ? colors.primary : colors.bgMuted }]}>
            <Text style={[styles.badgeText, { color: active ? colors.charcoal : colors.textMuted }]}>{label}</Text>
          </View>
        ) : null}
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
          {t.name}
        </Text>
        {lines.map((line) => (
          <Text key={line} style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
      <ChevronLeft size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    paddingStart: 14,
    overflow: 'hidden',
  },
  accent: { position: 'absolute', top: 0, bottom: 0, start: 0, width: 4 },
  thumb: { width: 96, height: 96, borderRadius: 14, overflow: 'hidden' },
  body: { flex: 1, gap: 4, alignItems: 'flex-start' },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: fontFamily.semibold },
  name: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.bold, textAlign: 'right', alignSelf: 'stretch' },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right', alignSelf: 'stretch' },
});
