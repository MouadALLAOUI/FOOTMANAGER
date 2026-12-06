import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { Calendar, Clock, Flame, MapPin, Shield, Swords, Users } from '@/components/icons';

import type { FeedMatch } from '@/api/matches';
import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { formatTime } from '@/utils/format';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

export function MatchCard({
  match,
  onPress,
}: {
  match: FeedMatch;
  onPress: () => void;
}): React.JSX.Element {
  const { t, formatDate, locale } = useI18n();
  const { colors, isDark } = useTheme();

  const hostTeamName = match.host_team?.name ?? t('match.unknownTeam', 'فريق مستضيف');
  const opponentTeam = (match as FeedMatch & { opponent_team?: { name?: string | null; logo_url?: string | null } | null }).opponent_team;
  const opponentTeamName = opponentTeam?.name ?? null;
  const hostLogo = resolveImageUrl(match.host_team?.logo_url);
  const opponentLogo = resolveImageUrl(opponentTeam?.logo_url);
  const terrainName = match.stadium?.name ?? match.custom_terrain_name ?? t('match.noTerrain', 'ملعب محلي');
  const city = match.stadium?.city ?? match.host_team?.city ?? '';
  const playerFormat = match.player_format ? match.player_format.toUpperCase() : '7V7';
  const spots = match.players_remaining ?? match.players_needed ?? 0;
  const isFull = Boolean(match.players_full);
  const needsPlayers = Boolean(match.needs_players);

  const spotsLabel = isFull
    ? t('match.full', 'مكتمل')
    : tr('{0} {1}', [spots, t('match.spotsLeftShort', 'أماكن متاحة')]);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
    >
      {/* Top Status Banner */}
      <View
        style={[
          styles.topBanner,
          {
            backgroundColor: colors.bgMuted,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.formatPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <Swords size={14} color={colors.charcoal} />
          <Text style={[styles.formatPillText, { color: colors.charcoal }]}>{playerFormat}</Text>
        </View>

        {needsPlayers ? (
          <View
            style={[
              styles.spotsPill,
              isFull ? styles.spotsPillFull : styles.spotsPillOpen,
            ]}
          >
            <Users size={14} color={isFull ? '#DC2626' : colors.charcoal} />
            <Text
              style={[
                styles.spotsPillText,
                isFull ? styles.spotsTextFull : styles.spotsTextOpen,
              ]}
            >
              {spotsLabel}
            </Text>
          </View>
        ) : (
          <View style={styles.challengePill}>
            <Flame size={14} color="#EA580C" />
            <Text style={styles.challengePillText}>{tr(tr('مباراة ودية'))}</Text>
          </View>
        )}
      </View>

      {/* Teams VS Row */}
      <View style={styles.teamsRow}>
        {/* Host Team (Right in RTL) */}
        <View style={styles.teamCol}>
          {hostLogo ? (
            <Image
              source={{ uri: hostLogo }}
              style={[styles.teamLogo, { borderColor: colors.primary }]}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.teamShield, { backgroundColor: colors.charcoal }]}>
              <Shield size={20} color="#FFFFFF" />
            </View>
          )}
          <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
            {hostTeamName}
          </Text>
          <Text style={[styles.teamRoleLabel, { color: colors.textMuted }]}>{tr(tr('المنظم'))}</Text>
        </View>

        {/* VS Badge */}
        <View
          style={[
            styles.vsBadge,
            {
              backgroundColor: isDark ? colors.surfaceCard : colors.charcoal,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.vsText, { color: colors.primary }]}>VS</Text>
        </View>

        {/* Opponent Team (Left in RTL) */}
        <View style={styles.teamCol}>
          {opponentLogo ? (
            <Image
              source={{ uri: opponentLogo }}
              style={[styles.teamLogo, { borderColor: opponentTeamName ? colors.primary : colors.border }]}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.teamShield,
                { backgroundColor: opponentTeamName ? colors.charcoal : colors.bgMuted },
              ]}
            >
              <Shield size={20} color={opponentTeamName ? '#FFFFFF' : colors.textMuted} />
            </View>
          )}
          <Text
            style={[
              styles.teamName,
              { color: opponentTeamName ? colors.text : colors.textMuted },
              !opponentTeamName && styles.waitingTeamText,
            ]}
            numberOfLines={1}
          >
            {opponentTeamName ?? tr('في انتظار المنافس')}
          </Text>
          <Text style={[styles.teamRoleLabel, { color: colors.textMuted }]}>{tr(tr('المنافس'))}</Text>
        </View>
      </View>

      {/* Metadata Chips Footer */}
      <View
        style={[
          styles.metaFooter,
          {
            backgroundColor: colors.bgMuted,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View style={styles.metaChip}>
          <Text style={[styles.metaChipText, { color: colors.text }]} numberOfLines={1}>
            {[terrainName, city].filter(Boolean).join(' • ')}
          </Text>
          <MapPin size={14} color={colors.charcoal} />
        </View>

        <View style={styles.metaDateTimeRow}>
          <View style={styles.metaChipSmall}>
            <Text style={[styles.metaChipText, { color: colors.text }]}>
              {formatTime(match.match_datetime, locale)}
            </Text>
            <Clock size={13} color={colors.charcoal} />
          </View>
          <View style={styles.metaChipSmall}>
            <Text style={[styles.metaChipText, { color: colors.text }]}>
              {formatDate(match.match_datetime)}
            </Text>
            <Calendar size={13} color={colors.charcoal} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#101418',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  topBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  formatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  formatPillText: {
    fontSize: 13,
    fontWeight: '900',
  },
  spotsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  spotsPillOpen: {
    backgroundColor: 'rgba(168, 255, 36, 0.22)',
  },
  spotsPillFull: {
    backgroundColor: '#FEE2E2',
  },
  spotsPillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  spotsTextOpen: {
    color: '#101418',
  },
  spotsTextFull: {
    color: '#DC2626',
  },
  challengePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  challengePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EA580C',
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  teamLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
  },
  teamShield: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamName: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  waitingTeamText: {
    fontWeight: '700',
  },
  teamRoleLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  vsBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  vsText: {
    fontSize: 13,
    fontWeight: '900',
  },
  metaFooter: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 6,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  metaDateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaChipSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaChipText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
