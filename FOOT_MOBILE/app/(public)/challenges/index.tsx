import React from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Calendar,
  Clock,
  Flame,
  MapPin,
  Plus,
  Shield,
} from "@/components/icons";

import { CairoText as Text } from "@/components/ui/CairoText";
import { fontFamily } from "@/theme/fonts";
import { useTheme } from "@/theme/ThemeProvider";
import { usePublicMatches } from "@/api/matches";
import { useAuth } from "@/auth/useAuth";
import { resolveImageUrl } from "@/utils/image";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { SignatureHero } from "@/components/ui/SignatureHero";
import { tr } from '@/i18n/tr';

export default function ChallengesListScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { isAuthenticated, role } = useAuth();

  const {
    data: matchesResponse,
    isLoading,
    isError,
    refetch,
  } = usePublicMatches();
  const matches = Array.isArray(matchesResponse?.data)
    ? matchesResponse.data
    : [];

  const handleCreateChallengePress = () => {
    if (isAuthenticated && role === "manager") {
      router.push("/(manager)/matches/create" as never);
    } else {
      // Only an approved manager can publish a challenge: guests sign in, other accounts see their profile.
      router.push((isAuthenticated ? "/(public)/profile" : "/(auth)") as never);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SignatureHero title={tr('التحديات')} art="matches" style={styles.hero} />

        {/* Create a challenge: the one action on this page */}
        <TouchableOpacity
          style={[
            styles.createCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={handleCreateChallengePress}
          activeOpacity={0.88}
          accessibilityRole="button"
        >
          <View
            style={[styles.createIcon, { backgroundColor: colors.primary }]}
          >
            <Plus size={22} color="#101418" />
          </View>
          <View style={styles.createTexts}>
            <Text style={[styles.createTitle, { color: colors.text }]}>
              {tr('إنشاء تحدٍّ جديد')}
            </Text>
            <Text style={[styles.createSubtitle, { color: colors.textMuted }]}>
              {tr('حدد الملعب والوقت، وانتظر فريقاً يقبل التحدي')}
            </Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {tr('التحديات المفتوحة')}
        </Text>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {tr('تعذّر تحميل التحديات')}
            </Text>
            <Text
              style={[styles.retry, { color: colors.text }]}
              onPress={() => void refetch()}
              accessibilityRole="button"
            >
              {tr('إعادة المحاولة')}
            </Text>
          </View>
        ) : matches.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Flame size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {tr('لا توجد تحديات مفتوحة حالياً')}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {tr('كن أول من يبادر بإنشاء تحدٍّ في منطقتك')}
            </Text>
          </View>
        ) : (
          matches.map((match) => {
            const location =
              match.stadium?.name || match.custom_terrain_name || null;
            const when = match.match_datetime
              ? new Date(match.match_datetime)
              : null;
            const logo = match.host_team?.logo_url
              ? resolveImageUrl(match.host_team.logo_url)
              : null;

            return (
              <TouchableOpacity
                key={match.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() =>
                  router.push(`/(public)/challenges/${match.id}` as never)
                }
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: colors.primaryMuted },
                    ]}
                  >
                    <Text style={[styles.badgeText, { color: colors.text }]}>
                      {tr('تحدٍّ مفتوح')}
                    </Text>
                  </View>
                  {location ? (
                    <View style={styles.metaRow}>
                      <MapPin size={13} color={colors.textMuted} />
                      <Text
                        style={[styles.meta, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        {location}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.teamRow}>
                  {logo ? (
                    <Image
                      source={{ uri: logo }}
                      style={[styles.logo, { borderColor: colors.border }]}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.logo,
                        styles.logoFallback,
                        {
                          backgroundColor: colors.bgMuted,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Shield size={20} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={styles.teamTexts}>
                    <Text
                      style={[styles.teamName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {match.host_team?.name ?? tr('فريق التحدي')}
                    </Text>
                    <Text style={[styles.meta, { color: colors.textMuted }]}>
                      {tr('يبحث عن منافس')}
                    </Text>
                  </View>
                </View>

                {when ? (
                  <View
                    style={[styles.timeRow, { borderTopColor: colors.border }]}
                  >
                    <View style={styles.metaRow}>
                      <Clock size={13} color={colors.textMuted} />
                      <Text style={[styles.meta, { color: colors.text }]}>
                        {when.toLocaleTimeString("ar-MA", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Calendar size={13} color={colors.textMuted} />
                      <Text style={[styles.meta, { color: colors.text }]}>
                        {when.toLocaleDateString("ar-MA", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                    </View>
                  </View>
                ) : null}

                <View style={[styles.cta, { backgroundColor: colors.primary }]}>
                  <Text style={styles.ctaText}>{tr(tr('عرض وقبول التحدي'))}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { marginHorizontal: -16, marginTop: -16 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 40,
  },
  retry: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
    textDecorationLine: "underline",
  },

  createCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  createIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  createTexts: { flex: 1, gap: 2 },
  createTitle: {
    fontSize: 15,
    fontFamily: fontFamily.black,
    textAlign: "right",
  },
  createSubtitle: {
    fontSize: 12,
    fontFamily: fontFamily.regular,
    textAlign: "right",
    lineHeight: 18,
  },

  sectionTitle: {
    fontSize: 18,
    fontFamily: fontFamily.black,
    textAlign: "right",
  },

  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 12 },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },
  meta: { fontSize: 12, fontFamily: fontFamily.regular, textAlign: "right" },

  teamRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: 48, height: 48, borderRadius: 14, borderWidth: 1 },
  logoFallback: { alignItems: "center", justifyContent: "center" },
  teamTexts: { flex: 1, gap: 2 },
  teamName: { fontSize: 16, fontFamily: fontFamily.black, textAlign: "right" },

  timeRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    paddingTop: 10,
  },

  cta: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  ctaText: { color: "#101418", fontSize: 14, fontFamily: fontFamily.extrabold },

  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: fontFamily.black,
    textAlign: "center",
  },
  emptySub: {
    fontSize: 13,
    fontFamily: fontFamily.regular,
    textAlign: "center",
    lineHeight: 20,
  },
});
