import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Menu, X } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { LogoPlaceholder } from '@/components/ui/LogoPlaceholder';
import { useAuth } from '@/auth/AuthProvider';
import { homeForRole } from '@/auth/homeForRole';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/fonts';

// Top-level screens (the bottom-bar tabs). They show the logo and the menu, no title.
const TOP_LEVEL = new Set([
  '(public)',
  '(public)/stadiums',
  '(public)/challenges',
  '(public)/tournaments',
  '(public)/profile',
  '(player)',
  '(player)/matches',
  '(player)/bookings',
  '(player)/team',
  '(player)/profile',
  '(manager)',
  '(manager)/team',
  '(manager)/matches',
  '(manager)/profile',
  '(terrain)',
  '(terrain)/bookings',
  '(terrain)/fields',
  '(terrain)/profile',
  '(admin)',
  '(admin)/profile',
  '(committee)',
  '(committee)/profile',
]);

// Titles for internal pages, keyed by route path (dynamic segments as written in the file name).
const INTERNAL_TITLES: Record<string, string> = {
  '(public)/book-match': 'header.book',
  '(public)/booking-confirm': 'header.bookingConfirm',
  '(public)/challenges/[id]': 'header.challengeDetail',
  '(public)/challenges/created/[id]': 'header.challengeCreated',
  '(public)/live': 'header.live',
  '(public)/live/[id]': 'header.live',
  '(public)/news': 'header.news',
  '(public)/news/[tournamentId]/[newsId]': 'header.newsItem',
  '(public)/tournaments/[id]': 'header.tournament',
  '(public)/tournaments/[id]/matches': 'header.matches',
  '(public)/tournaments/[id]/match/[matchId]': 'header.matchDetail',
  '(public)/tournaments/[id]/team/[teamId]': 'header.team',
  '(public)/tournaments/[id]/bracket': 'header.bracket',
  '(player)/applications': 'header.myApplications',
  '(player)/invitations/[id]': 'header.matchInvite',
  '(manager)/invitations': 'header.invitations',
  '(manager)/invitations/new': 'header.inviteTeam',
  '(manager)/invitations/match/[id]': 'header.trackInvites',
  '(manager)/invitations/tournament/[id]': 'header.tournamentInvite',
  '(committee)/tournaments/invitations': 'header.inviteTeams',
  '(player)/bookings/[id]': 'header.bookingDetail',
  '(player)/matches/[id]': 'header.matchDetail',
  '(player)/settings': 'header.settings',
  '(player)/favorites': 'header.favorites',
  '(player)/notifications': 'header.notifications',
  '(manager)/bookings': 'header.bookings',
  '(manager)/bookings/[id]': 'header.bookingDetail',
  '(manager)/matches/create': 'header.createMatch',
  '(manager)/matches/[id]': 'header.matchDetail',
  '(manager)/team/[id]': 'header.squadMember',
  '(manager)/terrain': 'header.fields',
  '(manager)/terrain/[id]': 'header.book',
  '(manager)/team-setup': 'header.teamSetup',
  '(manager)/settings': 'header.settings',
  '(manager)/notifications': 'header.notifications',
  '(terrain)/bookings/[id]': 'header.bookingDetail',
  '(terrain)/fields/[id]': 'header.fieldDetail',
  '(terrain)/setup': 'header.fieldSetup',
  '(terrain)/settings': 'header.settings',
  '(terrain)/notifications': 'header.notifications',
  '(committee)/tournaments': 'header.tournaments',
  '(committee)/tournaments/[id]': 'header.tournamentDetail',
  '(committee)/tournaments/new': 'header.newTournament',
  '(committee)/tournaments/edit': 'header.editTournament',
  '(committee)/tournaments/match': 'header.manageMatch',
  '(committee)/tournaments/squad': 'header.squad',
  '(committee)/settings': 'header.settings',
  '(committee)/notifications': 'header.notifications',
  '(admin)/approvals': 'header.approvals',
  '(admin)/users': 'header.users',
  '(admin)/settings': 'header.settings',
  '(admin)/notifications': 'header.notifications',
};

const MENU_LINKS: { label: string; path: string }[] = [
  { label: 'header.home', path: '/(public)' },
  { label: 'header.fields', path: '/(public)/stadiums' },
  { label: 'header.challenges', path: '/(public)/challenges' },
  { label: 'header.tournaments', path: '/(public)/tournaments' },
  { label: 'header.news', path: '/(public)/news' },
  { label: 'header.liveMatches', path: '/(public)/live' },
  { label: 'header.myAccount', path: '/(public)/profile' },
];

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

// One header for the whole app, rendered once by the root layout.
// Guest: lime menu button. Signed in: avatar (opens the same menu). Internal page: back arrow + title.
export function AppHeader(): React.JSX.Element | null {
  const segments: string[] = useSegments();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isRTL } = useTheme();
  const { user } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const routePath = useMemo(
    () => segments.filter((s) => s !== 'index').join('/'),
    [segments],
  );

  // The splash screens (app/index.tsx and the first-launch screen) have no header.
  if (segments.length === 0 || segments[0] === 'index' || routePath === '(public)/onboarding') return null;

  const isTopLevel = TOP_LEVEL.has(routePath);
  const title = isTopLevel ? '' : routePath === '(public)/stadiums/[id]' ? t('pitch.title') : (INTERNAL_TITLES[routePath] ? t(INTERNAL_TITLES[routePath]) : '');

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(public)' as never);
  };

  const go = (path: string) => {
    setMenuOpen(false);
    router.push(path as never);
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const endButton = isTopLevel ? (
    user ? (
      <TouchableOpacity
        onPress={() => setMenuOpen(true)}
        style={[styles.avatar, { backgroundColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel={t('header.menu')}
      >
        <Text style={[styles.avatarText, { color: colors.charcoal }]}>{initialsOf(user.name)}</Text>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity
        onPress={() => setMenuOpen(true)}
        style={[styles.iconBtn, { backgroundColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel={t('header.menu')}
      >
        <Menu size={22} color={colors.charcoal} />
      </TouchableOpacity>
    )
  ) : (
    <TouchableOpacity
      onPress={handleBack}
      style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}
      accessibilityRole="button"
      accessibilityLabel={t('header.back')}
    >
      <BackIcon size={22} color={colors.text} />
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.bar,
        { paddingTop: insets.top, backgroundColor: colors.bg, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.logoSlot}>
          <LogoPlaceholder size={40} />
        </View>

        {title ? (
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
        ) : null}

        <View style={styles.spacer} />
        <View style={styles.endSlot}>{endButton}</View>
      </View>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setMenuOpen(false)}>
          <Pressable style={[styles.drawer, { backgroundColor: colors.surface, paddingTop: insets.top + 12 }]}>
            <View style={styles.drawerTop}>
              <TouchableOpacity
                onPress={() => setMenuOpen(false)}
                style={[styles.iconBtn, { backgroundColor: colors.bgMuted }]}
                accessibilityRole="button"
                accessibilityLabel={t('header.close')}
              >
                <X size={22} color={colors.text} />
              </TouchableOpacity>
              <LogoPlaceholder size={40} />
            </View>

            <View style={styles.menuList}>
              {(user ? [{ label: t('nav.goToDashboard', 'لوحة التحكم'), path: homeForRole(user.role) as string }, ...MENU_LINKS] : MENU_LINKS).map((item) => (
                <TouchableOpacity key={item.path} style={styles.menuItem} onPress={() => go(item.path)}>
                  <Text style={[styles.menuText, { color: colors.text }]}>{t(item.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {user ? null : (
              <View style={[styles.drawerFooter, { borderTopColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.loginBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                  onPress={() => go('/(auth)')}
                >
                  <Text style={[styles.loginText, { color: colors.text }]}>{t('header.login')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.registerBtn, { backgroundColor: colors.primary }]}
                  onPress={() => go('/(auth)/register')}
                >
                  <Text style={[styles.registerText, { color: colors.charcoal }]}>{t('header.register')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
  },
  logoSlot: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  title: {
    position: 'absolute',
    start: 56,
    end: 56,
    textAlign: 'center',
    fontSize: 17,
    fontFamily: fontFamily.bold,
  },
  spacer: { flex: 1 },
  endSlot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // 44px: the minimum touch target on iOS (44pt), close to Android's 48dp.
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontFamily: fontFamily.black,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 20, 24, 0.6)',
    alignItems: 'flex-start',
  },
  drawer: {
    width: '78%',
    maxWidth: 320,
    height: '100%',
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  drawerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    marginBottom: 12,
  },
  menuList: {
    flex: 1,
    gap: 4,
  },
  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  menuText: {
    fontSize: 16,
    fontFamily: fontFamily.bold,
  },
  drawerFooter: {
    paddingTop: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  loginBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  loginText: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
  },
  registerBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  registerText: {
    fontSize: 14,
    fontFamily: fontFamily.extrabold,
  },
});
