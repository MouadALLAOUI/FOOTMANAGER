import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { SignatureHero } from '@/components/ui/SignatureHero';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Trophy } from '@/components/icons';
import { EmptyState } from '@/components/ui/EmptyState';

import { useNewsFeed, type NewsFeedItem } from '@/api/publicNews';
import { ThemedArt } from '@/components/art/variants';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('ar-MA', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function NewsFeedScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { items, isLoading, isFetching, isError, refetch } = useNewsFeed();

  const hero = <SignatureHero title={tr('الأخبار')} subtitle={tr('أخبار البطولات المنشورة')} art="news" />;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      {isLoading ? (
        <>
          {hero}
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        </>
      ) : isError && items.length === 0 ? (
        <>
          {hero}
          <View style={styles.center}>
            <Text style={[styles.message, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل الأخبار'))}</Text>
            <Text style={[styles.retry, { color: colors.text }]} onPress={() => refetch()} accessibilityRole="button">
              {tr('إعادة المحاولة')}
            </Text>
          </View>
        </>
      ) : items.length === 0 ? (
        <>
          {hero}
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <EmptyState icon="news" title={tr('لا توجد أخبار منشورة بعد')} description={tr('أخبار البطولات تظهر هنا فور نشرها من اللجنة المنظمة.')} />
          </View>
        </>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => `${item.tournamentId}-${item.id}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<View style={styles.hero}>{hero}</View>}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.text} />}
          renderItem={({ item }) => (
            <NewsCard
              item={item}
              onPress={() => router.push(`/(public)/news/${item.tournamentId}/${item.id}` as any)}
            />
          )}
        />
      )}
    </View>
  );
}

function NewsCard({ item, onPress }: { item: NewsFeedItem; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  const image = resolveImageUrl(item.cover_thumbnail_url || item.cover_url) || null;
  const date = formatDate(item.published_at ?? item.created_at);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <View style={[styles.cover, { backgroundColor: colors.bgMuted }]}>
        {image ? (
          <Image source={{ uri: image }} style={styles.coverImage} resizeMode="cover" />
        ) : (
          <ThemedArt scene="news" width="100%" height="100%" />
        )}
      </View>

      <View style={styles.body}>
        <View style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
          <Trophy size={12} color={colors.textMuted} />
          <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
            {item.tournamentName}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {date ? <Text style={[styles.date, { color: colors.textMuted }]}>{date}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  message: { fontSize: 14, fontFamily: fontFamily.regular, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  hero: { marginHorizontal: -16 },
  emptyCard: { borderRadius: 16, borderWidth: 1, marginHorizontal: 16, marginTop: 8 },

  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  cover: { height: 160, alignItems: 'center', justifyContent: 'center' },
  coverImage: { width: '100%', height: '100%' },
  body: { padding: 14, gap: 8 },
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
  title: { fontSize: 16, fontFamily: fontFamily.extrabold, textAlign: 'right', lineHeight: 24 },
  date: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: 'right' },
});
