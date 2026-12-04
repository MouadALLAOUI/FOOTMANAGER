import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useTeamPage, useTournamentStandings } from '@/api/publicTournaments';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

interface Side {
  id: number;
  name: string;
  logo_path?: string | null;
}

// Eloquent serialises relations in snake_case; the older type declared camelCase, so both are read.
interface RecentMatch {
  id: number;
  home_score?: number | null;
  away_score?: number | null;
  home_team?: Side;
  away_team?: Side;
  homeTeam?: Side;
  awayTeam?: Side;
}

const POSITIONS: Record<string, string> = {
  goalkeeper: 'حارس مرمى',
  defender: 'مدافع',
  midfielder: 'وسط',
  forward: 'مهاجم',
};

// Public team profile inside a tournament. Only what the API returns is shown.
export default function TeamTournamentProfileScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { id: tournamentId, teamId } = useLocalSearchParams<{ id: string; teamId: string }>();

  const { data: standingsResponse } = useTournamentStandings(tournamentId);
  const { data: teamResponse, isLoading, isError, refetch } = useTeamPage(teamId);
  const teamData = teamResponse?.data;
  const team = teamData?.team;

  // The team's row in this tournament, if it is ranked in one of its groups.
  let standing: { rank: number; group?: string | null; points: number; played: number } | null = null;
  for (const group of standingsResponse?.data?.groups ?? []) {
    const index = group.rows?.findIndex((r) => String(r.team_id) === String(teamId)) ?? -1;
    if (index >= 0) {
      const row = group.rows[index];
      standing = { rank: index + 1, group: group.name, points: row.points, played: row.played };
      break;
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (isError || !team) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={[styles.muted, { color: colors.textMuted }]}>تعذّر تحميل صفحة الفريق</Text>
        <Pressable onPress={() => void refetch()} accessibilityRole="button" style={styles.textBtn}>
          <Text style={[styles.textBtnLabel, { color: colors.text }]}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    );
  }

  const squad = teamData?.squad ?? [];
  const recent = (teamData?.recent_matches ?? []) as RecentMatch[];
  const card = [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[card, styles.hero]}>
        <TeamLogo logoUrl={team.logo_url} size={72} />
        <Text style={[styles.name, { color: colors.text }]}>{team.name}</Text>
        {[team.city, standing?.group].filter(Boolean).map((line) => (
          <Text key={String(line)} style={[styles.muted, { color: colors.textMuted }]}>{line}</Text>
        ))}
      </View>

      {standing ? (
        <View style={styles.statRow}>
          {[
            { label: 'المركز', value: standing.rank },
            { label: 'النقاط', value: standing.points },
            { label: 'المباريات', value: standing.played },
          ].map((s) => (
            <View key={s.label} style={[card, styles.stat]}>
              <Text style={[styles.statValue, { color: colors.text }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.sectionHead}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>آخر النتائج</Text>
        <Pressable
          onPress={() => router.push(`/(public)/tournaments/${tournamentId}/matches` as never)}
          accessibilityRole="button"
          style={styles.textBtn}
        >
          <Text style={[styles.textBtnLabel, { color: colors.text }]}>مباريات البطولة</Text>
        </Pressable>
      </View>
      <View style={card}>
        {recent.length === 0 ? (
          <Text style={[styles.muted, { color: colors.textMuted }]}>لا توجد نتائج مسجلة بعد</Text>
        ) : (
          recent.map((m) => {
            const home = m.home_team ?? m.homeTeam;
            const away = m.away_team ?? m.awayTeam;
            return (
              <View key={m.id} style={styles.matchRow}>
                <Text style={[styles.matchTeam, { color: colors.text }]} numberOfLines={1}>{home?.name ?? '—'}</Text>
                <Text style={[styles.score, { color: colors.text }]}>
                  {m.home_score ?? '—'} - {m.away_score ?? '—'}
                </Text>
                <Text style={[styles.matchTeam, styles.matchTeamEnd, { color: colors.text }]} numberOfLines={1}>{away?.name ?? '—'}</Text>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.sectionHead}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>اللاعبون</Text>
      </View>
      <View style={card}>
        {squad.length === 0 ? (
          <Text style={[styles.muted, { color: colors.textMuted }]}>لم تُضف قائمة اللاعبين بعد</Text>
        ) : (
          squad.map((p) => (
            <View key={p.id} style={styles.playerRow}>
              <Text style={[styles.number, { color: colors.text, backgroundColor: colors.bgMuted }]}>{p.number ?? '—'}</Text>
              <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>{p.name}</Text>
              {p.position ? (
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  {POSITIONS[p.position.toLowerCase()] ?? p.position}
                </Text>
              ) : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 12 },
  hero: { alignItems: 'center', gap: 6 },
  name: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'center' },
  muted: { fontSize: 13, fontFamily: fontFamily.regular, textAlign: 'center' },
  statRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', padding: 12, gap: 2 },
  statValue: { fontSize: 22, fontFamily: fontFamily.black },
  statLabel: { fontSize: 12, fontFamily: fontFamily.semibold },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  sectionTitle: { fontSize: 16, fontFamily: fontFamily.bold },
  textBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  textBtnLabel: { fontSize: 13, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  matchTeam: { flex: 1, fontSize: 13, fontFamily: fontFamily.semibold },
  matchTeamEnd: { textAlign: 'left' },
  score: { fontSize: 15, fontFamily: fontFamily.black },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: { minWidth: 32, textAlign: 'center', borderRadius: 8, paddingVertical: 4, fontSize: 13, fontFamily: fontFamily.bold, overflow: 'hidden' },
  playerName: { flex: 1, fontSize: 14, fontFamily: fontFamily.semibold },
});
