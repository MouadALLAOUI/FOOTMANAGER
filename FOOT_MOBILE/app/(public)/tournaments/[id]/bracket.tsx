import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { TeamLogo } from '@/components/tournament/TeamLogo';
import { useTournamentBracket, type BracketFixture, type BracketRound } from '@/api/publicTournaments';
import { useTheme } from '@/theme/ThemeProvider';

// Knockout bracket, read-only. Teams that are not decided yet are labelled, never invented.
export default function TournamentBracketScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch } = useTournamentBracket(id);
  const rounds: BracketRound[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
            {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>تعذّر تحميل الشجرة الإقصائية</Text>
          <Text style={[styles.retry, { color: colors.text }]} onPress={() => void refetch()} accessibilityRole="button">
            إعادة المحاولة
          </Text>
        </View>
      ) : rounds.length === 0 ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>لم تُحدَّد الشجرة الإقصائية بعد</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {rounds.map((round) => (
            <View key={round.round_id} style={styles.round}>
              <Text style={[styles.roundTitle, { color: colors.text }]}>{round.name}</Text>
              {round.fixtures.map((fixture) => (
                <FixtureCard key={fixture.id} fixture={fixture} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// The API reports 0-0 on fixtures that have not been played: show a score only once play has started.
const NOT_STARTED = ['scheduled', 'warmup', 'cancelled', 'postponed'];

function FixtureCard({ fixture }: { fixture: BracketFixture }): React.JSX.Element {
  const { colors } = useTheme();
  const started = fixture.status != null && !NOT_STARTED.includes(fixture.status);
  const hasScore = started && fixture.home_score != null && fixture.away_score != null;
  const when = fixture.scheduled_at
    ? new Date(fixture.scheduled_at).toLocaleString('ar-MA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;

  // A bye advances one team without a match: show it as such, not as a missing opponent.
  if (fixture.bye_team && !fixture.home_team && !fixture.away_team) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TeamRow name={fixture.bye_team.name} logoUrl={fixture.bye_team.logo_url} />
        <Text style={[styles.meta, { color: colors.textMuted }]}>تأهل مباشر</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TeamRow
        name={fixture.home_team?.name ?? 'بانتظار الفريق'}
        logoUrl={fixture.home_team?.logo_url}
        score={hasScore ? fixture.home_score : null}
        winner={fixture.winner_team_id != null && fixture.winner_team_id === fixture.home_team?.id}
        muted={!fixture.home_team}
      />
      <TeamRow
        name={fixture.away_team?.name ?? 'بانتظار الفريق'}
        logoUrl={fixture.away_team?.logo_url}
        score={hasScore ? fixture.away_score : null}
        winner={fixture.winner_team_id != null && fixture.winner_team_id === fixture.away_team?.id}
        muted={!fixture.away_team}
      />
      {when ? <Text style={[styles.meta, { color: colors.textMuted }]}>{when}</Text> : null}
    </View>
  );
}

function TeamRow({
  name,
  logoUrl,
  score,
  winner,
  muted,
}: {
  name: string;
  logoUrl?: string | null;
  score?: number | null;
  winner?: boolean;
  muted?: boolean;
}): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={styles.teamRow}>
      <TeamLogo logoUrl={logoUrl} size={28} />
      <Text
        style={[
          styles.teamName,
          { color: muted ? colors.textMuted : colors.text },
          winner ? styles.teamNameWinner : null,
        ]}
        numberOfLines={1}
      >
        {name}
      </Text>
      {score != null ? (
        <Text style={[styles.score, { color: colors.text }, winner ? styles.teamNameWinner : null]}>{score}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 20, paddingTop: 8 },
  round: { gap: 10 },
  roundTitle: { fontSize: 16, fontFamily: fontFamily.black, textAlign: 'right' },
  card: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 8 },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teamName: { flex: 1, fontSize: 14, fontFamily: fontFamily.bold, textAlign: 'right' },
  teamNameWinner: { fontFamily: fontFamily.black },
  score: { fontSize: 15, fontFamily: fontFamily.black, minWidth: 20, textAlign: 'center' },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
});
