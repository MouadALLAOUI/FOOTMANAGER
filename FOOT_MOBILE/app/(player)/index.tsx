import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Clock, Inbox, MapPin, Search, Shield, Trophy } from '@/components/icons';

import { usePlayerBookings } from '@/api/bookings';
import { useMyTeam } from '@/api/team';
import { useAuth } from '@/auth/AuthProvider';
import { roleLabel } from '@/auth/roles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/spacing';

// Corner radius for dashboard cards and tiles (spec: 12px).
const CARD_RADIUS = 12;

export default function PlayerHomeScreen(): React.JSX.Element {
  const { user, refreshUser } = useAuth();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const router = useRouter();

  const [refreshing, setRefreshing] = useState(false);
  const { data: teamData, refetch: refetchTeam } = useMyTeam();
  const { data: bookingsData, refetch: refetchBookings } = usePlayerBookings('upcoming');

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshUser(), refetchTeam(), refetchBookings()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refetchTeam, refetchBookings]);

  const team = teamData?.team;
  const greeting = user?.name
    ? locale === 'ar'
      ? `مرحباً ${user.name}!`
      : locale === 'fr'
        ? `Bonjour ${user.name} !`
        : `Hello ${user.name}!`
    : t('home.welcome', 'مرحباً بك!');

  const subGreeting = team?.name || roleLabel('player', locale as 'ar' | 'en' | 'fr');

  // One accent for every shortcut keeps the grid on the brand palette.
  const shortcuts = [
    {
      key: 'find',
      label: t('home.findMatch', 'البحث عن مباراة'),
      Icon: Search,
      href: '/(player)/matches',
      badge: null,
    },
    {
      key: 'team',
      label: t('nav.team', 'فريقي'),
      Icon: Shield,
      href: '/(player)/team',
      badge: team ? null : t('common.join', 'انضم'),
    },
    {
      key: 'bookings',
      label: t('nav.bookings', 'حجوزاتي'),
      Icon: Calendar,
      href: '/(player)/bookings',
      badge: null,
    },
    {
      key: 'applications',
      label: t('nav.applications', 'طلباتي'),
      Icon: Inbox,
      href: '/(player)/applications',
      badge: null,
    },
  ];

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} tintColor={colors.text} />
        }
      >
        {/* Greeting with avatar */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.greetingTitle, { color: colors.text }]}>{greeting}</Text>
            <Text style={[styles.greetingSub, { color: colors.textMuted }]}>{subGreeting}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(player)/profile' as never)}
            accessibilityRole="button"
            accessibilityLabel={t('nav.profile', 'الملف الشخصي')}
          >
            <Avatar uri={user?.avatar_thumbnail_url ?? user?.avatar_url} name={user?.name} size="md" />
          </Pressable>
        </View>

        {/* Next match or empty state */}
        <View style={styles.sectionHeader}>
          <AppText variant="h2" style={{ color: colors.text }}>
            {t('home.upcomingMatches', 'المباراة القادمة')}
          </AppText>
        </View>

        {bookingsData?.data && bookingsData.data.length > 0 ? (() => {
          const booking = bookingsData.data[0];
          const stadiumName = booking.stadium?.name ?? t('common.stadium', 'الملعب');
          const stadiumCity = booking.stadium?.city ? ` · ${booking.stadium.city}` : '';
          const bookingDateStr = booking.booking_date
            ? `${booking.booking_date}${booking.start_time ? ` · ${booking.start_time.slice(0, 5)}` : ''}`
            : '';
          const isPending = booking.status === 'pending' || booking.reservation_status === 'pending';

          return (
            <Card style={styles.matchCard}>
              <View style={styles.badgeRow}>
                <Badge
                  label={isPending ? t('common.status.pending', 'قيد الانتظار') : t('match.status.scheduled', 'مؤكدة')}
                  variant={isPending ? 'pending' : 'available'}
                />
                {bookingDateStr ? (
                  <View style={styles.dateRow}>
                    <Clock size={13} color={colors.textMuted} />
                    <Text style={[styles.dateTimeText, { color: colors.textMuted }]}>{bookingDateStr}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.matchTeamsRow}>
                <View style={styles.teamColumn}>
                  <TeamLogo uri={team?.logo_thumbnail_url ?? team?.logo_url} size="md" />
                  <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                    {team?.name ?? user?.name ?? t('nav.team', 'فريقي')}
                  </Text>
                </View>

                <View style={[styles.vsBadge, { backgroundColor: colors.bgMuted }]}>
                  <Text style={[styles.vsText, { color: colors.textMuted }]}>VS</Text>
                </View>

                <View style={styles.teamColumn}>
                  <TeamLogo size="md" />
                  <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                    {booking.team?.name ?? stadiumName}
                  </Text>
                </View>
              </View>

              <View style={[styles.matchVenueRow, { borderTopColor: colors.border }]}>
                <MapPin size={15} color={colors.textMuted} />
                <Text style={[styles.venueName, { color: colors.textMuted }]}>
                  {stadiumName}
                  {stadiumCity}
                </Text>
              </View>
            </Card>
          );
        })() : (
          <Card style={styles.emptyCard}>
            <EmptyState
              title={t('home.noUpcomingMatchTitle', 'لا توجد مباريات قادمة')}
              description={t('home.noUpcomingMatchDesc', 'انضم لفريق أو تصفح المباريات المفتوحة للمشاركة.')}
              actionLabel={t('home.findMatch', 'البحث عن مباراة')}
              onAction={() => router.push('/(player)/matches' as never)}
            />
          </Card>
        )}

        {/* Shortcuts: 2 x 2 grid */}
        <View style={styles.sectionHeader}>
          <AppText variant="h2" style={{ color: colors.text }}>
            {t('home.quickActions', 'إجراءات سريعة')}
          </AppText>
        </View>

        <View style={styles.shortcutsGrid}>
          {shortcuts.map((item) => {
            const Icon = item.Icon;
            return (
              <Pressable
                key={item.key}
                onPress={() => router.push(item.href as never)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={({ pressed }) => [
                  styles.shortcutTile,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.88 : 1,
                    transform: pressed ? [{ scale: 0.98 }] : [],
                  },
                ]}
              >
                <View style={[styles.shortcutIconBox, { backgroundColor: colors.primaryMuted }]}>
                  <Icon size={26} color={colors.text} />
                </View>
                <Text style={[styles.shortcutLabel, { color: colors.text }]}>{item.label}</Text>
                {item.badge ? (
                  <View style={styles.shortcutBadgeWrap}>
                    <Badge label={item.badge} variant="warning" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Tournaments promo */}
        <View style={[styles.tipsBanner, { backgroundColor: colors.charcoal }]}>
          <View style={[styles.tipsIconCircle, { backgroundColor: colors.primary }]}>
            <Trophy size={20} color={colors.textOnPrimary} />
          </View>
          <View style={styles.tipsTextWrap}>
            <Text style={[styles.tipsTitle, { color: colors.textOnDark }]}>
              {t('home.tournamentsPromoTitle', 'بطولات الأحياء القادمة')}
            </Text>
            <Text style={[styles.tipsDesc, { color: colors.textOnDark }]}>
              {t('home.tournamentsPromoDesc', 'تابع نتائج وجداول مباريات البطولات المحلية')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  headerTextWrap: {
    flex: 1,
    gap: 4,
  },
  greetingTitle: {
    fontSize: 24,
    fontFamily: fontFamily.extrabold,
  },
  greetingSub: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchCard: {
    padding: spacing.lg,
    borderRadius: CARD_RADIUS,
    gap: spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateTimeText: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
  },
  matchTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
  },
  teamColumn: {
    alignItems: 'center',
    gap: spacing.xs,
    width: 100,
  },
  teamName: {
    fontSize: 13,
    fontFamily: fontFamily.bold,
    textAlign: 'center',
  },
  vsBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: {
    fontSize: 12,
    fontFamily: fontFamily.extrabold,
  },
  matchVenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  venueName: {
    fontSize: 13,
  },
  emptyCard: {
    padding: spacing.md,
    borderRadius: CARD_RADIUS,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  shortcutTile: {
    width: '47.5%',
    minHeight: 110,
    padding: spacing.md,
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  shortcutIconBox: {
    width: 50,
    height: 50,
    borderRadius: CARD_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
    textAlign: 'center',
  },
  shortcutBadgeWrap: {
    position: 'absolute',
    top: 8,
    end: 8,
  },
  tipsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: CARD_RADIUS,
    marginTop: spacing.xs,
  },
  tipsIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipsTextWrap: {
    flex: 1,
    gap: 4,
  },
  tipsTitle: {
    fontSize: 15,
    fontFamily: fontFamily.extrabold,
  },
  tipsDesc: {
    fontSize: 12,
    lineHeight: 16,
    opacity: 0.8,
  },
});
