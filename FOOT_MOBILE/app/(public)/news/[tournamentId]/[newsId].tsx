import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Calendar, Trophy } from '@/components/icons';

import { useTournamentNewsDetail } from '@/api/publicNews';
import { useTournamentDetail } from '@/api/publicTournaments';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('ar-MA', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function NewsDetailScreen(): React.JSX.Element {
  const { tournamentId, newsId } = useLocalSearchParams<{ tournamentId: string; newsId: string }>();
  const { colors } = useTheme();
  const { data, isLoading, isError, isFetching, refetch } = useTournamentNewsDetail(tournamentId, newsId);
  const { data: tournamentData } = useTournamentDetail(tournamentId);
  const news = data?.data;
  const tournamentName = tournamentData?.data?.name ?? null;
  const image = resolveImageUrl(news?.cover_url) || null;
  const date = formatDate(news?.published_at ?? news?.created_at);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
            {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError || !news ? (
        <View style={styles.center}>
          <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل الخبر'))}</Text>
          <Text style={[styles.retry, { color: colors.text }]} onPress={() => void refetch()} accessibilityRole="button">
            {tr('إعادة المحاولة')}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} tintColor={colors.text} />}
        >
          {image ? (
            <Image source={{ uri: image }} style={styles.cover} resizeMode="cover" />
          ) : null}

          {tournamentName ? (
            <View style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
              <Trophy size={12} color={colors.textMuted} />
              <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
                {tournamentName}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.title, { color: colors.text }]}>{news.title}</Text>

          {date ? (
            <View style={styles.dateRow}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={[styles.date, { color: colors.textMuted }]}>{date}</Text>
            </View>
          ) : null}

          {news.content ? (
            <Text style={[styles.body, { color: colors.text }]}>{news.content}</Text>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  content: { paddingHorizontal: 16, paddingBottom: 32, paddingTop: 8, gap: 14 },

  cover: { width: '100%', height: 200, borderRadius: 12 },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  chipText: { fontSize: 12, fontFamily: fontFamily.bold, flexShrink: 1 },
  title: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'right', lineHeight: 32 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  date: { fontSize: 13, fontFamily: fontFamily.regular },
  body: { fontSize: 15, fontFamily: fontFamily.regular, textAlign: 'right', lineHeight: 26 },
});
