import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Image, ImageSourcePropType, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Activity,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  Clock,
  Edit2,
  Landmark,
  Mail,
  Minus,
  MapPin,
  Shield,
  ShieldCheck,
  Star,
  Trophy,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { useTeamMembers, useTeamProfile } from '@/api/managerTeam';
import { useManagerMatchRequests } from '@/api/managerMatches';
import { useManagerBookings } from '@/api/managerBookings';
import { useUnreadNotificationCount } from '@/api/notifications';
import { useOnboardingStatus } from '@/api/onboarding';
import { useI18n } from '@/i18n/I18nProvider';
import { Button } from '@/components/ui/Button';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type Colors = ReturnType<typeof useTheme>['colors'];

// ── Preset Team Logos Map ──────────────────────────────────────────
const PRESET_LOGOS: Record<number, ImageSourcePropType> = {
  1: require('../../assets/preset-team-logo-1.png'),
  2: require('../../assets/preset-team-logo-2.png'),
  3: require('../../assets/preset-team-logo-3.png'),
  4: require('../../assets/preset-team-logo-4.png'),
  5: require('../../assets/preset-team-logo-5.png'),
  6: require('../../assets/preset-team-logo-6.png'),
};

// Team numbers the profile may carry. Missing values render as "—", never as invented figures.
interface TeamStats {
  matches_played?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  rank?: number | string;
  points?: number | string;
}

function orDash(value: number | string | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

export default function ManagerDashboardScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user, refreshUser } = useAuth();

  // ── Real API Queries ──
  const { data: profileData, refetch: refetchProfile } = useTeamProfile();
  const { data: membersData, refetch: refetchMembers } = useTeamMembers();
  const { data: matchesData, refetch: refetchMatches } = useManagerMatchRequests();
  const { data: bookingsData, refetch: refetchBookings } = useManagerBookings('all');
  const { data: notifData } = useUnreadNotificationCount();
  const { data: onboarding } = useOnboardingStatus();
  const { t } = useI18n();

  // ── Cached Setup Data Fallbacks ──
  const [step1Data] = useState(() => {
    try {
      return (
        persistentStorage.getJson<{
          name?: string;
          logoUri?: string;
          presetId?: number;
        }>('manager.pendingTeamInfo') ?? {}
      );
    } catch {
      return {};
    }
  });

  const [step3Data] = useState(() => {
    try {
      return (
        persistentStorage.getJson<{
          category?: string;
          teamType?: string;
          primaryColor?: string;
          secondaryColor?: string;
        }>('manager.pendingAdditionalInfo') ?? {}
      );
    } catch {
      return {};
    }
  });

  const [refreshing, setRefreshing] = useState(false);

  // ── Pull-to-refresh ──
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        refreshUser(),
        refetchProfile(),
        refetchMembers(),
        refetchMatches(),
        refetchBookings(),
      ]);
    } catch {
      // ignore network errors
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refetchProfile, refetchMembers, refetchMatches, refetchBookings]);

  // ── Derived Team Identity Data ──
  const teamName: string = useMemo(() => {
    if (profileData?.team?.name) return profileData.team.name;
    if (step1Data.name?.trim()) return step1Data.name.trim();
    if (typeof user?.team?.name === 'string') return user.team.name;
    return tr('فريقي');
  }, [profileData, step1Data, user]);

  const teamCategory: string = useMemo(() => {
    if (profileData?.team?.category) return profileData.team.category;
    if (step3Data.category?.trim()) return step3Data.category.trim();
    return tr('فريق كرة قدم');
  }, [profileData, step3Data]);

  const teamLogoSource: ImageSourcePropType = useMemo(() => {
    if (profileData?.team?.logo_url) {
      return { uri: profileData.team.logo_url };
    }
    if (step1Data.logoUri) {
      return { uri: step1Data.logoUri };
    }
    const pid = step1Data.presetId ?? 1;
    return PRESET_LOGOS[pid] ?? PRESET_LOGOS[1];
  }, [profileData, step1Data]);

  // ── Derived Statistics: null when the API has no value ──
  const teamStats = profileData?.team as unknown as TeamStats | undefined;
  const playersCount: number | null = membersData?.players?.length ?? null;
  const matchesCount = teamStats?.matches_played ?? null;
  const winsCount = teamStats?.wins ?? null;
  const drawsCount = teamStats?.draws ?? null;
  const lossesCount = teamStats?.losses ?? null;
  const rankNumber = teamStats?.rank ?? null;
  const teamPoints = teamStats?.points ?? null;
  const unreadCount = notifData?.unread_count ?? 0;

  // ── Next Pitch Booking: null when there is no confirmed booking ──
  const upcomingBooking = useMemo(() => {
    const confirmed = (bookingsData?.bookings ?? []).find((b) => b.status === 'confirmed');
    if (!confirmed) return null;
    return {
      stadiumName: confirmed.terrain?.name || '—',
      dateStr: confirmed.booking_date || '—',
      timeStr:
        confirmed.start_time && confirmed.end_time
          ? `${confirmed.start_time.slice(0, 5)} - ${confirmed.end_time.slice(0, 5)}`
          : '—',
    };
  }, [bookingsData]);

  // ── Next Match: null when there is no accepted or open match request ──
  const upcomingMatch = useMemo(() => {
    const upcoming = (matchesData?.match_requests ?? []).find(
      (m) => m.status === 'accepted' || m.status === 'open'
    );
    if (!upcoming) return null;
    return {
      hostName: upcoming.host_team?.name || teamName,
      opponentName: upcoming.opponent_team?.name || tr('في انتظار منافس'),
      dateStr: upcoming.match_datetime
        ? new Date(upcoming.match_datetime).toLocaleDateString('ar-MA', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '—',
      timeStr: upcoming.match_datetime?.slice(11, 16) || '—',
      stadiumName: upcoming.stadium?.name || '—',
    };
  }, [matchesData, teamName]);

  return (
    <View style={styles.root}>
      <StatusBar style={colors.bg === '#101211' ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.text]} />}
      >
        {onboarding?.is_completed === false ? (
          <Button title={t('setup.cta')} onPress={() => router.push('/(manager)/team-setup' as never)} fullWidth />
        ) : null}

        {/* ─── Team identity and ranking ─── */}
        <View style={styles.teamIdentityRow}>
          <View style={styles.teamCard}>
            <View style={styles.teamLogoContainer}>
              <Image source={teamLogoSource} style={styles.teamLogoImg} resizeMode="contain" />
              <Pressable
                onPress={() => router.push('/(manager)/profile')}
                style={styles.editLogoBtn}
                accessibilityRole="button"
                accessibilityLabel={tr('تعديل الملف الشخصي')}
              >
                <Edit2 size={11} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.teamTextsWrap}>
              <Text style={styles.teamNameText} numberOfLines={2}>
                {teamName}
              </Text>
              <Text style={styles.teamCategoryText}>{t(`setup.category_${teamCategory}`, teamCategory)}</Text>
              {user?.status === 'approved' || user?.status === 'pending' ? (
                <View style={styles.approvedBadge}>
                  {user.status === 'approved' ? <Check size={11} color={colors.text} strokeWidth={3} /> : null}
                  <Text style={styles.approvedBadgeText}>
                    {user.status === 'approved' ? tr('معتمد من الإدارة') : tr('قيد المراجعة')}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.rankingCard}>
            <View style={styles.rankingTopRow}>
              <Text style={styles.rankingTitle}>{tr(tr('التصنيف'))}</Text>
              <Text style={styles.rankingNumber}>#{orDash(rankNumber)}</Text>
            </View>
            <View style={styles.rankingDivider} />
            <View style={styles.rankingBottomRow}>
              <Star size={16} color={colors.text} />
              <View style={styles.rankingPointsTexts}>
                <Text style={styles.rankingPointsLabel}>{tr(tr('نقاط الفريق'))}</Text>
                <Text style={styles.rankingPointsValue}>{orDash(teamPoints)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ─── Statistics ─── */}
        <View style={styles.statsBar}>
          <StatCell icon={Users} value={playersCount === null ? '—' : tr('{0} لاعباً', [playersCount])} colors={colors} />
          <View style={styles.statDivider} />
          <StatCell icon={Activity} value={tr('{0} مباريات', [orDash(matchesCount)])} colors={colors} />
          <View style={styles.statDivider} />
          <StatCell icon={Trophy} value={tr('{0} انتصارات', [orDash(winsCount)])} colors={colors} />
          <View style={styles.statDivider} />
          <StatCell icon={Minus} value={tr('{0} تعادلات', [orDash(drawsCount)])} colors={colors} />
          <View style={styles.statDivider} />
          <StatCell icon={X} value={tr('{0} هزيمة', [orDash(lossesCount)])} colors={colors} />
        </View>

        {/* ─── Next match and next booking ─── */}
        <View style={styles.infoCardsRow}>
          <Pressable
            onPress={() => router.push('/(manager)/matches')}
            style={({ pressed }) => [styles.infoCard, pressed && styles.btnPressed]}
            accessibilityRole="button"
          >
            <View style={styles.infoCardHeader}>
              <Calendar size={14} color={colors.text} />
              <Text style={styles.infoCardHeaderTitle}>{tr(tr('المباراة القادمة'))}</Text>
            </View>

            {upcomingMatch ? (
              <View style={styles.infoCardBody}>
                <View style={styles.matchVsRow}>
                  <View style={styles.matchTeamCol}>
                    <Image source={teamLogoSource} style={styles.matchTeamLogo} resizeMode="contain" />
                    <Text style={styles.matchTeamName} numberOfLines={1}>
                      {upcomingMatch.hostName}
                    </Text>
                  </View>

                  <Text style={styles.vsBadge}>VS</Text>

                  <View style={styles.matchTeamCol}>
                    <View style={styles.opponentLogoTile}>
                      <Shield size={16} color={colors.textMuted} />
                    </View>
                    <Text style={styles.matchTeamName} numberOfLines={1}>
                      {upcomingMatch.opponentName}
                    </Text>
                  </View>
                </View>

                <View style={styles.matchDetailsBlock}>
                  <DetailRow icon={Calendar} text={upcomingMatch.dateStr} styles={styles} colors={colors} />
                  <DetailRow icon={Clock} text={upcomingMatch.timeStr} bold styles={styles} colors={colors} />
                  <DetailRow icon={MapPin} text={upcomingMatch.stadiumName} styles={styles} colors={colors} />
                </View>
              </View>
            ) : (
              <View style={styles.emptyBody}>
                <Text style={styles.emptyText}>{tr(tr('لا توجد مباراة قادمة'))}</Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/(public)/stadiums')}
            style={({ pressed }) => [styles.infoCard, pressed && styles.btnPressed]}
            accessibilityRole="button"
          >
            <View style={styles.infoCardHeader}>
              <Landmark size={14} color={colors.text} />
              <Text style={styles.infoCardHeaderTitle}>{tr(tr('حجز الملعب القادم'))}</Text>
            </View>

            {upcomingBooking ? (
              <View style={styles.infoCardBody}>
                <View style={styles.stadiumTile}>
                  <MapPin size={22} color={colors.text} />
                </View>

                <Text style={styles.stadiumNameTitle} numberOfLines={1}>
                  {upcomingBooking.stadiumName}
                </Text>

                <View style={styles.bookingDetailsBlock}>
                  <DetailRow icon={Calendar} text={upcomingBooking.dateStr} styles={styles} colors={colors} />
                  <DetailRow icon={Clock} text={upcomingBooking.timeStr} bold styles={styles} colors={colors} />
                </View>

                <View style={styles.confirmedPill}>
                  <Check size={11} color={colors.textOnPrimary} strokeWidth={3} />
                  <Text style={styles.confirmedPillText}>{tr(tr('مؤكّد'))}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.emptyBody}>
                <Text style={styles.emptyText}>{tr(tr('لا يوجد حجز قادم'))}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* ─── Services grid ─── */}
        <View style={styles.servicesGrid}>
          <View style={styles.servicesRow}>
            <ServiceCard
              icon={Trophy}
              title={tr('البطولات')}
              onPress={() => router.push('/(public)/tournaments')}
              styles={styles}
              colors={colors}
            />
            <ServiceCard
              icon={Activity}
              title={tr('المباريات والتحديات')}
              onPress={() => router.push('/(manager)/matches')}
              styles={styles}
              colors={colors}
            />
            <ServiceCard
              icon={Users}
              title={tr('إدارة اللاعبين')}
              highlighted
              onPress={() => router.push('/(manager)/team')}
              styles={styles}
              colors={colors}
            />
          </View>

          <View style={styles.servicesRow}>
            <ServiceCard
              icon={Bell}
              title={tr('الإشعارات')}
              badge={unreadCount > 0 ? unreadCount : undefined}
              onPress={() => router.push('/(manager)/notifications')}
              styles={styles}
              colors={colors}
            />
            <ServiceCard
              icon={Calendar}
              title={tr('حجوزات الملعب')}
              onPress={() => router.push('/(public)/stadiums')}
              styles={styles}
              colors={colors}
            />
            <ServiceCard
              icon={ShieldCheck}
              title={tr('معلومات الفريق')}
              onPress={() => {
                Alert.alert(
                  tr('معلومات الفريق'),
                  tr('اسم الفريق: {0}\nالتصنيف: #{1}\nالفئة: {2}\nالنقاط: {3}', [teamName, orDash(rankNumber), t(`setup.category_${teamCategory}`, teamCategory), orDash(teamPoints)])
                );
              }}
              styles={styles}
              colors={colors}
            />
          </View>

          <View style={styles.servicesRow}>
            <ServiceCard
              icon={Mail}
              title={tr('الدعوات')}
              onPress={() => router.push('/(manager)/invitations' as never)}
              styles={styles}
              colors={colors}
            />
            <ServiceCard
              icon={UserPlus}
              title={tr('دعوة لاعبين')}
              onPress={() => router.push('/(manager)/invitations/new' as never)}
              styles={styles}
              colors={colors}
            />
          </View>
        </View>

        {/* ─── Tournament banner ─── */}
        <Pressable
          onPress={() => router.push('/(public)/tournaments')}
          style={({ pressed }) => [styles.tournamentBanner, pressed && styles.btnPressed]}
          accessibilityRole="button"
        >
          <View style={styles.bannerIconTile}>
            <Trophy size={26} color={colors.textOnPrimary} />
          </View>

          <View style={styles.bannerTextsWrap}>
            <Text style={styles.bannerTitleText}>{tr(tr('سجّل فريقك في البطولات'))}</Text>
            <Text style={styles.bannerSubtitleText}>{tr(tr('شارك في البطولات الرسمية ونافس على الألقاب'))}</Text>
          </View>

          <View style={styles.bannerActionCircle}>
            <ChevronLeft size={18} color={colors.textOnPrimary} strokeWidth={3} />
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function StatCell({
  icon: Icon,
  value,
  colors,
}: {
  icon: LucideIcon;
  value: string;
  colors: Colors;
}): React.JSX.Element {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Icon size={16} color={colors.text} />
      <Text style={{ fontSize: 10, fontFamily: fontFamily.extrabold, color: colors.text, textAlign: 'center' }}>
        {value}
      </Text>
    </View>
  );
}

function DetailRow({
  icon: Icon,
  text,
  bold,
  styles,
  colors,
}: {
  icon: LucideIcon;
  text: string;
  bold?: boolean;
  styles: ReturnType<typeof makeStyles>;
  colors: Colors;
}): React.JSX.Element {
  return (
    <View style={styles.detailRow}>
      <Icon size={11} color={colors.textMuted} />
      <Text style={bold ? styles.detailTextBold : styles.detailText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function ServiceCard({
  icon: Icon,
  title,
  badge,
  highlighted,
  onPress,
  styles,
  colors,
}: {
  icon: LucideIcon;
  title: string;
  badge?: number;
  highlighted?: boolean;
  onPress: () => void;
  styles: ReturnType<typeof makeStyles>;
  colors: Colors;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.serviceCard,
        highlighted && styles.serviceCardHighlighted,
        pressed && styles.btnPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {badge !== undefined ? (
        <View style={styles.serviceBadge}>
          <Text style={styles.serviceBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <View style={[styles.serviceIconTile, highlighted && { backgroundColor: colors.primary }]}>
        <Icon size={20} color={highlighted ? colors.textOnPrimary : colors.text} />
      </View>
      <Text style={styles.serviceCardTitle} numberOfLines={2}>
        {title}
      </Text>
      <View style={styles.serviceArrowCircle}>
        <ChevronLeft size={13} color={colors.text} strokeWidth={2.5} />
      </View>
    </Pressable>
  );
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    scrollContent: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 96 },

    // Team identity and ranking
    teamIdentityRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    teamCard: {
      flex: 1.6,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: c.border,
      gap: 10,
    },
    teamLogoContainer: {
      width: 58,
      height: 58,
      borderRadius: 12,
      backgroundColor: c.bgMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    teamLogoImg: { width: 52, height: 52 },
    editLogoBtn: {
      position: 'absolute',
      bottom: -2,
      left: -2,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    teamTextsWrap: { flex: 1, alignItems: 'flex-end' },
    teamNameText: { fontSize: 17, fontFamily: fontFamily.black, color: c.text, textAlign: 'right' },
    teamCategoryText: {
      fontSize: 11,
      fontFamily: fontFamily.medium,
      color: c.textMuted,
      marginTop: 2,
      marginBottom: 6,
      textAlign: 'right',
    },
    approvedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: c.primaryMuted,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    approvedBadgeText: { fontSize: 10, fontFamily: fontFamily.extrabold, color: c.text },

    rankingCard: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: c.border,
      justifyContent: 'space-between',
    },
    rankingTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rankingTitle: { fontSize: 11, fontFamily: fontFamily.semibold, color: c.textMuted },
    rankingNumber: { fontSize: 17, fontFamily: fontFamily.black, color: c.text },
    rankingDivider: { height: 1, backgroundColor: c.border, marginVertical: 4 },
    rankingBottomRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rankingPointsTexts: { alignItems: 'flex-end' },
    rankingPointsLabel: { fontSize: 9, fontFamily: fontFamily.semibold, color: c.textMuted },
    rankingPointsValue: { fontSize: 13, fontFamily: fontFamily.black, color: c.text },

    // Statistics
    statsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: c.surface,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 4,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    statDivider: { width: 1, height: 28, backgroundColor: c.border },

    // Info cards
    infoCardsRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    infoCard: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    infoCardHeader: {
      backgroundColor: c.primaryMuted,
      paddingVertical: 10,
      paddingHorizontal: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    infoCardHeaderTitle: { fontSize: 12, fontFamily: fontFamily.extrabold, color: c.text },
    infoCardBody: { padding: 10, gap: 8 },
    emptyBody: { padding: 14, minHeight: 120, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontSize: 12, fontFamily: fontFamily.semibold, color: c.textMuted, textAlign: 'center' },

    matchVsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    matchTeamCol: { flex: 1, alignItems: 'center', gap: 4 },
    matchTeamLogo: { width: 32, height: 32 },
    opponentLogoTile: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: c.bgMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    matchTeamName: { fontSize: 10, fontFamily: fontFamily.extrabold, color: c.text, textAlign: 'center' },
    vsBadge: { fontSize: 11, fontFamily: fontFamily.black, color: c.textMuted, paddingHorizontal: 4 },
    matchDetailsBlock: { gap: 4, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 },
    bookingDetailsBlock: { gap: 4 },
    detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    detailText: { fontSize: 10, color: c.textMuted, fontFamily: fontFamily.medium, flexShrink: 1 },
    detailTextBold: { fontSize: 10, color: c.text, fontFamily: fontFamily.extrabold, flexShrink: 1 },

    stadiumTile: {
      height: 52,
      borderRadius: 12,
      backgroundColor: c.primaryMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stadiumNameTitle: { fontSize: 11, fontFamily: fontFamily.extrabold, color: c.text, textAlign: 'right' },
    confirmedPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: c.primary,
      borderRadius: 999,
      paddingVertical: 4,
      paddingHorizontal: 10,
    },
    confirmedPillText: { fontSize: 10, fontFamily: fontFamily.extrabold, color: c.textOnPrimary },

    // Services grid
    servicesGrid: { gap: 10, marginBottom: 10 },
    servicesRow: { flexDirection: 'row', gap: 10 },
    serviceCard: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 4,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      minHeight: 112,
      overflow: 'hidden',
      gap: 6,
    },
    serviceCardHighlighted: { borderColor: c.primary, borderWidth: 1.5, backgroundColor: c.primaryMuted },
    serviceIconTile: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.primaryMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    serviceCardTitle: {
      fontSize: 11,
      fontFamily: fontFamily.extrabold,
      color: c.text,
      textAlign: 'center',
      minHeight: 28,
    },
    serviceArrowCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.bgMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    serviceBadge: {
      position: 'absolute',
      top: 6,
      end: 8,
      backgroundColor: c.danger,
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    serviceBadgeText: { color: c.textOnDark, fontSize: 9, fontFamily: fontFamily.extrabold },

    // Tournament banner
    tournamentBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.charcoal,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 14,
      gap: 10,
    },
    bannerIconTile: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bannerTextsWrap: { flex: 1, alignItems: 'flex-end', paddingHorizontal: 4 },
    bannerTitleText: { fontSize: 15, fontFamily: fontFamily.black, color: c.textOnDark, textAlign: 'right' },
    bannerSubtitleText: {
      fontSize: 11,
      fontFamily: fontFamily.medium,
      color: c.textOnDark,
      opacity: 0.8,
      marginTop: 2,
      textAlign: 'right',
    },
    bannerActionCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },

    btnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  });
}
