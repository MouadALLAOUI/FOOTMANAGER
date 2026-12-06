import { LiveDot } from '@/components/ui/LiveDot';
import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, Clock, MapPin, Trophy, type LucideIcon } from '@/components/icons';

import { TeamLogo } from '@/components/tournament/TeamLogo';
import { useTournamentDetail, useTournamentFixtures, type TournamentFixtureItem } from '@/api/publicTournaments';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type MatchFilter = 'all' | 'today' | 'upcoming' | 'finished';

const FILTERS: { key: MatchFilter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'today', label: 'اليوم' },
  { key: 'upcoming', label: 'القادمة' },
  { key: 'finished', label: 'انتهت' },
];

function isFinishedFixture(f: TournamentFixtureItem): boolean {
  return (
    f.status === 'finished' ||
    f.status === 'completed' ||
    f.match?.status === 'finished' ||
    (f.match?.home_score != null && f.match?.away_score != null)
  );
}

// Local calendar day, so "today" and the date headers agree on the device's timezone.
function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDayHeader(date: Date): string {
  return date.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' });
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        { backgroundColor: colors.surface, borderColor: colors.border },
        selected && { backgroundColor: colors.primary, borderColor: colors.primary },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      activeOpacity={0.85}
    >
      <Text
        style={[
          styles.chipText,
          { color: colors.textMuted },
          selected && { color: colors.textOnPrimary, fontFamily: fontFamily.extrabold },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function InfoLine({ icon: Icon, text }: { icon: LucideIcon; text: string }): React.JSX.Element {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.infoLine}>
      <Icon size={14} color={isDark ? colors.primary : colors.text} />
      <Text style={[styles.infoText, { color: colors.textMuted }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export default function TournamentMatchesScreen(): React.JSX.Element {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const accent = isDark ? colors.primary : colors.text;

  const [activeFilter, setActiveFilter] = useState<MatchFilter>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');

  const { data: detailResponse, isLoading: isDetailLoading } = useTournamentDetail(id);
  const tournament = detailResponse?.data;

  const { data: fixturesResponse, isLoading: isFixturesLoading } = useTournamentFixtures(id);
  const fixtures = useMemo(() => fixturesResponse?.data ?? [], [fixturesResponse]);

  const availableGroups = useMemo(() => {
    const names = new Set<string>();
    fixtures.forEach((f) => {
      if (f.group_name) names.add(f.group_name);
    });
    return Array.from(names);
  }, [fixtures]);

  const groupedByDate = useMemo(() => {
    const todayKey = localDayKey(new Date());
    const filtered = fixtures.filter((f) => {
      if (selectedGroup !== 'all' && f.group_name !== selectedGroup) return false;

      const finished = isFinishedFixture(f);
      const scheduled = f.scheduled_at ? new Date(f.scheduled_at) : null;

      if (activeFilter === 'finished') return finished;
      if (activeFilter === 'upcoming') return !finished;
      if (activeFilter === 'today') return scheduled !== null && localDayKey(scheduled) === todayKey;
      return true;
    });

    // Keep the API order; matches without a date go under their own heading.
    const groups = new Map<string, { label: string; items: TournamentFixtureItem[] }>();
    filtered.forEach((f) => {
      const key = f.scheduled_at ? localDayKey(new Date(f.scheduled_at)) : 'no-date';
      const label = f.scheduled_at ? formatDayHeader(new Date(f.scheduled_at)) : tr('بدون موعد');
      const entry = groups.get(key) ?? { label, items: [] };
      entry.items.push(f);
      groups.set(key, entry);
    });
    return Array.from(groups.values());
  }, [fixtures, activeFilter, selectedGroup]);

  const title = tournament?.name ?? (isDetailLoading ? tr('جاري التحميل...') : '');
  const locationText = [tournament?.location, tournament?.stadium?.name].filter(Boolean).join(' - ') || null;
  const datesText = tournament?.start_date
    ? `${tr('من')} ${new Date(tournament.start_date).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' })}${
        tournament.end_date
          ? tr(' إلى {0}', [new Date(tournament.end_date).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short', year: 'numeric' })])
          : ''
      }`
    : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Tournament summary: only the facts the API returned */}
        {/* Hidden until the tournament has something to show */}
        {title || locationText || datesText ? (
          <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {tournament?.status === 'in_progress' ? (
              <View style={[styles.livePill, { backgroundColor: colors.primaryMuted }]}>
                <LiveDot color={colors.primary} size={7} />
                <Text style={[styles.livePillText, { color: colors.text }]}>{tr(tr('جارية'))}</Text>
              </View>
            ) : null}
            <Text style={[styles.summaryTitle, { color: colors.text }]}>{title}</Text>
            {locationText ? <InfoLine icon={MapPin} text={locationText} /> : null}
            {datesText ? <InfoLine icon={Calendar} text={datesText} /> : null}
          </View>
        ) : null}

        {/* Date filters */}
        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <FilterChip
              key={f.key}
              label={f.label}
              selected={activeFilter === f.key}
              onPress={() => setActiveFilter(f.key)}
            />
          ))}
        </View>

        {/* Group filters, shown only when the fixtures name their groups */}
        {availableGroups.length > 0 ? (
          <View style={styles.filterRow}>
            <FilterChip label={tr('جميع المجموعات')} selected={selectedGroup === 'all'} onPress={() => setSelectedGroup('all')} />
            {availableGroups.map((name) => (
              <FilterChip
                key={name}
                label={name}
                selected={selectedGroup === name}
                onPress={() => setSelectedGroup(name)}
              />
            ))}
          </View>
        ) : null}

        {isFixturesLoading ? (
          <ActivityIndicator color={accent} style={styles.loader} />
        ) : groupedByDate.length > 0 ? (
          groupedByDate.map((group, gIdx) => (
            <View key={`${group.label}-${gIdx}`} style={styles.dayBlock}>
              <View style={styles.dayHeader}>
                <Calendar size={16} color={accent} />
                <Text style={[styles.dayHeaderText, { color: colors.text }]}>{group.label}</Text>
              </View>

              {group.items.map((m) => {
                const finished = isFinishedFixture(m);
                const { home, away } = {
                  home: m.match?.home_score ?? m.home_score ?? null,
                  away: m.match?.away_score ?? m.away_score ?? null,
                };
                const when = m.scheduled_at ? new Date(m.scheduled_at) : null;
                const stadiumName = m.stadium?.name || tournament?.stadium?.name || null;
                const roundLabel = m.group_name || m.round_name;
                const matchIdentifier = m.match?.id || m.id;

                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.matchCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => router.push(`/(public)/tournaments/${id}/match/${matchIdentifier}` as any)}
                    activeOpacity={0.88}
                  >
                    {roundLabel ? (
                      <View style={[styles.roundPill, { backgroundColor: colors.bgMuted }]}>
                        <Text style={[styles.roundPillText, { color: colors.textMuted }]}>{roundLabel}</Text>
                      </View>
                    ) : null}

                    <View style={styles.matchRow}>
                      <View style={styles.teamColumn}>
                        <TeamLogo logoUrl={m.home_team?.logo_url} />
                        <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={2}>
                          {m.home_team?.name || tr('لم يحدد بعد')}
                        </Text>
                      </View>

                      <View style={styles.centerBox}>
                        {finished && home != null && away != null ? (
                          <View style={[styles.scorePill, { backgroundColor: colors.primary }]}>
                            <Text style={[styles.scoreText, { color: colors.textOnPrimary }]}>
                              {home} - {away}
                            </Text>
                          </View>
                        ) : when ? (
                          <View style={[styles.timePill, { backgroundColor: colors.primaryMuted }]}>
                            <Clock size={13} color={accent} />
                            <Text style={[styles.timeText, { color: colors.text }]}>{formatTime(when)}</Text>
                          </View>
                        ) : (
                          <Text style={[styles.noTimeText, { color: colors.textSubtle }]}>{tr(tr('موعد غير محدد'))}</Text>
                        )}
                      </View>

                      <View style={styles.teamColumn}>
                        <TeamLogo logoUrl={m.away_team?.logo_url} />
                        <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={2}>
                          {m.away_team?.name || tr('لم يحدد بعد')}
                        </Text>
                      </View>
                    </View>

                    {stadiumName ? (
                      <View style={[styles.stadiumRow, { borderTopColor: colors.border }]}>
                        <MapPin size={12} color={colors.textSubtle} />
                        <Text style={[styles.stadiumText, { color: colors.textMuted }]} numberOfLines={1}>
                          {stadiumName}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Trophy size={32} color={colors.textSubtle} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>{tr(tr('لا توجد مباريات تطابق هذا التصنيف'))}</Text>
          </View>
        )}
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 24, paddingHorizontal: 16 },
  loader: { marginTop: 40 },

  summary: { borderRadius: 12, borderWidth: 1, padding: 14, marginTop: 12, gap: 6, alignItems: 'flex-end' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  livePillText: { fontSize: 11, fontFamily: fontFamily.extrabold },
  summaryTitle: { fontSize: 17, fontFamily: fontFamily.black, textAlign: 'right' },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'right' },

  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },

  dayBlock: { marginTop: 18, gap: 10 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayHeaderText: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right' },

  matchCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  roundPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  roundPillText: { fontSize: 10, fontFamily: fontFamily.bold },
  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  teamColumn: { flex: 1, alignItems: 'center', gap: 6 },
  teamName: { fontSize: 12, fontFamily: fontFamily.extrabold, textAlign: 'center' },
  centerBox: { minWidth: 84, alignItems: 'center' },
  scorePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10 },
  scoreText: { fontSize: 15, fontFamily: fontFamily.black },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timeText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  noTimeText: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'center' },
  stadiumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  stadiumText: { fontSize: 11, fontFamily: fontFamily.semibold },

  emptyCard: {
    alignItems: 'center',
    gap: 10,
    padding: 24,
    marginTop: 18,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyText: { fontSize: 13, fontFamily: fontFamily.semibold, textAlign: 'center' },
});
