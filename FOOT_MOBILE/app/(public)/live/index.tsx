import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { LiveDot } from '@/components/ui/LiveDot';
import { SignatureHero } from '@/components/ui/SignatureHero';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { useLiveMatches, type LiveMatch } from '@/api/liveMatches';
import { periodLabel, minuteLabel } from '@/components/live/liveLabels';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

export default function LiveMatchesScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, isError, isFetching, refetch } = useLiveMatches();
  const matches: LiveMatch[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        <SignatureHero title={tr('مباشر')} subtitle={tr('المباريات التي تُلعب الآن')} art="matches" style={styles.hero} />
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل المباريات المباشرة'))}</Text>
            <Text style={[styles.retry, { color: colors.text }]} onPress={() => void refetch()} accessibilityRole="button">
              {tr('إعادة المحاولة')}
            </Text>
          </View>
        ) : matches.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <EmptyState
              icon="matches"
              title={tr('لا توجد مباريات مباشرة الآن')}
              description={tr('عندما تنطلق مباراة في بطولة ستظهر هنا بالنتيجة والدقيقة.')}
              actionLabel={tr('البطولات')}
              onAction={() => router.push('/(public)/tournaments' as never)}
            />
          </View>
        ) : (
          matches.map((match) => (
            <TouchableOpacity
              key={match.id}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push(`/(public)/live/${match.id}` as never)}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel={tr('{0} ضد {1}', [match.home_team.name ?? '', match.away_team.name ?? ''])}
            >
              <View style={styles.topRow}>
                <View style={[styles.liveBadge, { backgroundColor: colors.primary }]}>
                  <LiveDot color={colors.textOnPrimary} />
                  <Text style={[styles.liveBadgeText, { color: colors.textOnPrimary }]}>{periodLabel(match.status)}</Text>
                </View>
                <Text style={[styles.meta, { color: colors.textMuted }]}>{minuteLabel(match)}</Text>
              </View>
              <View style={styles.scoreRow}>
                <TeamSide name={match.home_team.name} logoUrl={match.home_team.logo_url} />
                <Text style={[styles.score, { color: colors.text }]}>
                  {match.score.home ?? 0} - {match.score.away ?? 0}
                </Text>
                <TeamSide name={match.away_team.name} logoUrl={match.away_team.logo_url} />
              </View>
              {match.stadium?.name ? <Text style={[styles.meta, { color: colors.textMuted }]}>{match.stadium.name}</Text> : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function TeamSide({ name, logoUrl }: { name: string | null; logoUrl?: string | null }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={styles.side}>
      <TeamLogo logoUrl={logoUrl} size={36} />
      <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
        {name ?? '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 40 },
  hero: { marginHorizontal: -16, marginBottom: 4 },
  emptyCard: { borderRadius: 16, borderWidth: 1 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  liveBadgeText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  side: { flex: 1, alignItems: 'center', gap: 6 },
  teamName: { fontSize: 13, fontFamily: fontFamily.bold, textAlign: 'center' },
  score: { fontSize: 22, fontFamily: fontFamily.black, minWidth: 64, textAlign: 'center' },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
});
