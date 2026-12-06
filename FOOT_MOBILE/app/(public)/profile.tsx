import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronLeft,
  LogIn,
  Mail,
  MessageCircle,
  Phone,
  User,
  UserPlus,
} from "@/components/icons";

import { CairoText as Text } from "@/components/ui/CairoText";
import { fontFamily } from "@/theme/fonts";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { SignatureHero } from "@/components/ui/SignatureHero";
import { useTheme } from "@/theme/ThemeProvider";
import { useAuth } from "@/auth/AuthProvider";
import { homeForRole } from "@/auth/homeForRole";
import { get } from "@/api/client";
import { tr } from '@/i18n/tr';

const ROLE_LABELS: Record<string, string> = {
  manager: "مدير فريق",
  player: "لاعب",
  terrain_owner: "صاحب ملعب",
  committee: "منظم بطولات",
  admin: "مسؤول المنصة",
  sub_admin: "مسؤول المنصة",
};

export default function PublicProfileScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { sessionState, user, logout } = useAuth();

  const isAuthenticated = sessionState === "authenticated" && user;
  const dashboard = isAuthenticated ? String(homeForRole(user.role)) : null;

  // Same cache entry as the home screen: contact details come from the platform settings.
  const { data: homeData } = useQuery({
    queryKey: ["public", "home"],
    queryFn: async () => {
      try {
        const res = await get<any>("/v1/home");
        return res?.data || res;
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
  });
  const platform = homeData?.platform;

  // Only rows that do something are listed.
  const menuItems = [
    dashboard && dashboard !== "/(public)"
      ? {
          key: "notifications",
          label: tr('الإشعارات'),
          icon: Bell,
          onPress: () => router.push(`${dashboard}/notifications` as never),
        }
      : null,
    platform?.contact_phone
      ? {
          key: "phone",
          label: tr('اتصل بالدعم'),
          icon: Phone,
          onPress: () => void Linking.openURL(`tel:${platform.contact_phone}`),
        }
      : null,
    platform?.whatsapp_number
      ? {
          key: "whatsapp",
          label: tr('واتساب الدعم'),
          icon: MessageCircle,
          onPress: () =>
            void Linking.openURL(
              `https://wa.me/${String(platform.whatsapp_number).replace(/\D/g, "").replace(/^0/, "212")}`,
            ),
        }
      : null,
    platform?.contact_email
      ? {
          key: "email",
          label: tr('راسل الدعم'),
          icon: Mail,
          onPress: () =>
            void Linking.openURL(`mailto:${platform.contact_email}`),
        }
      : null,
  ].filter((item) => item !== null);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SignatureHero
          size="compact"
          title={tr('حسابي')}
          art="account"
          style={styles.hero}
        />

        {isAuthenticated ? (
          <View
            style={[
              styles.card,
              styles.centered,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarInitial}>
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </Text>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {user.name}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {ROLE_LABELS[user.role] ?? ""}
            </Text>

            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.primaryMuted,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => router.push(dashboard as never)}
              activeOpacity={0.88}
              accessibilityRole="button"
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                {tr('الدخول إلى لوحة التحكم')}
              </Text>
              <ChevronLeft size={16} color={colors.text} />
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={[
              styles.card,
              styles.centered,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: colors.primaryMuted },
              ]}
            >
              <User size={30} color={colors.text} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {tr('مرحباً بك في أجي نقصرو!')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {tr('سجل الدخول أو أنشئ حساباً جديداً لحجز الملاعب وتحدي الفرق')}
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push("/(auth)")}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <LogIn size={18} color="#101418" />
                <Text style={styles.primaryBtnText}>{tr(tr('تسجيل الدخول'))}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => router.push("/(auth)/register")}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <UserPlus size={18} color={colors.text} />
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                  {tr('إنشاء حساب جديد')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {menuItems.length > 0 ? (
          <View
            style={[
              styles.card,
              styles.menu,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              const isLast = index === menuItems.length - 1;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  style={[
                    styles.menuRow,
                    !isLast && {
                      borderBottomColor: colors.border,
                      borderBottomWidth: 1,
                    },
                  ]}
                >
                  <Icon size={18} color={colors.textMuted} />
                  <Text style={[styles.menuLabel, { color: colors.text }]}>
                    {item.label}
                  </Text>
                  <ChevronLeft size={18} color={colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {isAuthenticated ? (
          <TouchableOpacity
            style={[
              styles.logoutBtn,
              { backgroundColor: colors.bgMuted, borderColor: colors.border },
            ]}
            onPress={() => logout()}
            activeOpacity={0.88}
            accessibilityRole="button"
          >
            <Text style={[styles.logoutText, { color: colors.danger }]}>
              {tr('تسجيل الخروج')}
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  hero: { marginHorizontal: -16, marginTop: -16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, gap: 8 },
  centered: { alignItems: "center" },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  avatarInitial: {
    color: "#101418",
    fontSize: 24,
    fontFamily: fontFamily.black,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  title: { fontSize: 18, fontFamily: fontFamily.black, textAlign: "center" },
  subtitle: {
    fontSize: 13,
    fontFamily: fontFamily.regular,
    textAlign: "center",
    lineHeight: 20,
  },

  actions: { alignSelf: "stretch", gap: 10, marginTop: 10 },
  primaryBtn: {
    minHeight: 44,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  primaryBtnText: {
    color: "#101418",
    fontSize: 15,
    fontFamily: fontFamily.extrabold,
  },
  secondaryBtn: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 10,
  },
  secondaryBtnText: { fontSize: 14, fontFamily: fontFamily.extrabold },

  menu: { paddingVertical: 6, paddingHorizontal: 14 },
  languageHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingVertical: 14,
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    textAlign: "right",
  },

  logoutBtn: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  logoutText: { fontSize: 14, fontFamily: fontFamily.extrabold },
});
