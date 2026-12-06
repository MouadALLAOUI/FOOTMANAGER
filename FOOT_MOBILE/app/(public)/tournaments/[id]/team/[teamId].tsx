import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { Bell, Check, MapPin, Share2, Star, Trophy, User, Users } from '@/components/icons';
import {
  useTeamPage,
  useToggleTeamFollow,
  useTournamentDetail,
  useTournamentStandings,
  type TournamentStandingRow,
} from '@/api/publicTournaments';
import { TeamLogo } from '@/components/tournament/TeamLogo';
import { CairoText as Text } from '@/components/ui/CairoText';
import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { useToast } from '@/components/ui/Toast';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

const POSITIONS: Record<string, string> = {
  goalkeeper: 'حارس مرمى',
  defender: 'مدافع',
  midfielder: 'وسط',
  forward: 'مهاجم',
};

// Day and time in local time, written without Intl so it works on every device.
function formatWhen(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Team profile inside one tournament. Only what the API returns is shown; a missing value is left out.
export default function TeamTournamentProfileScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const { id: tournamentId, teamId } = useLocalSearchParams<{ id: string; teamId: string }>();

  const { data: standingsResponse } = useTournamentStandings(tournamentId);
  const { data: tournamentResponse } = useTournamentDetail(tournamentId);
  const { data: teamResponse, isLoading, isError, refetch } = useTeamPage(teamId);
  const toggleFollow = useToggleTeamFollow(teamId);
  // Follow state shown straight away; cleared once the refetched page carries the server value.
  const [optimisticFollow, setOptimisticFollow] = useState<boolean | null>(null);
  const teamData = teamResponse?.data;
  const team = teamData?.team;

  // This team's row in the tournament standings, when it is ranked in a group.
  let standing: { row: TournamentStandingRow; rank: number; group: string | null } | null = null;
  for (const group of standingsResponse?.data?.groups ?? []) {
    const index = group.rows?.findIndex((r) => String(r.team_id) === String(teamId)) ?? -1;
    if (index >= 0) {
      standing = { row: group.rows[index], rank: index + 1, group: group.name ?? null };
      break;
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (isError || !team) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('تعذّر تحميل صفحة الفريق'))}</Text>
        <Pressable onPress={() => void refetch()} accessibilityRole="button" style={styles.textBtn}>
          <Text style={[styles.textBtnLabel, { color: colors.text }]}>{tr(tr('إعادة المحاولة'))}</Text>
        </Pressable>
      </View>
    );
  }

  const squad = teamData?.squad ?? [];
  const recent = teamData?.recent_matches ?? [];
  const upcoming = teamData?.upcoming_matches ?? [];
  const announcements = (teamData?.announcements ?? []).filter((a) => a.title || a.message).slice(0, 3);
  const tournamentName = tournamentResponse?.data?.name ?? null;
  const following = optimisticFollow ?? Boolean(teamData?.is_following);

  // Numbers: the standings row of this tournament first, the team's own totals otherwise.
  const figures = standing
    ? {
        played: standing.row.played,
        wins: standing.row.wins,
        draws: standing.row.draws,
        losses: standing.row.losses,
        goalsFor: standing.row.goals_for,
        goalsAgainst: standing.row.goals_against,
        points: standing.row.points,
      }
    : teamData?.stats
      ? {
          played: teamData.stats.matches_played ?? null,
          wins: teamData.stats.wins ?? null,
          draws: teamData.stats.draws ?? null,
          losses: teamData.stats.losses ?? null,
          goalsFor: teamData.stats.goals_for ?? null,
          goalsAgainst: teamData.stats.goals_against ?? null,
          points: teamData.stats.points ?? null,
        }
      : null;
  // only the three results the backend can give; anything else is not shown
  const form = (standing?.row.form ?? []).filter((f) => f === 'W' || f === 'D' || f === 'L');

  const info: { label: string; value: string; icon: typeof Trophy }[] = [
    team.city ? { label: tr('المدينة'), value: team.city, icon: MapPin } : null,
    team.primary_stadium ? { label: tr('الملعب'), value: team.primary_stadium.name, icon: MapPin } : null,
    standing?.group ? { label: tr('المجموعة'), value: standing.group, icon: Trophy } : null,
    team.category ? { label: tr('الفئة'), value: team.category, icon: Users } : null,
    team.manager ? { label: tr('المدرب'), value: team.manager, icon: User } : null,
    team.captain ? { label: tr('القائد'), value: team.captain.name, icon: Star } : null,
  ].filter((x): x is { label: string; value: string; icon: typeof Trophy } => x !== null);

  const onToggleFollow = () => {
    if (!isAuthenticated) {
      router.push('/(auth)' as never);
      return;
    }
    const next = !following;
    setOptimisticFollow(next);
    toggleFollow.mutate(next, {
      onSuccess: () => setOptimisticFollow(null),
      onError: () => {
        setOptimisticFollow(null);
        toast.show(tr('تعذّر تحديث المتابعة، حاول مجدداً'), 'error');
      },
    });
  };

  const onShare = () => {
    const lines = [team.name];
    if (standing) {
      lines.push(tr('المركز {0}', [standing.rank]) + (standing.group ? ` · ${standing.group}` : '') + ' · ' + tr('{0} نقطة', [standing.row.points]));
    }
    if (tournamentName) lines.push(tournamentName);
    void Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Identity: charcoal panel, the crest on a white disc, lime rank, follow and share */}
        <View style={[styles.hero, { backgroundColor: colors.charcoal }]}>
          <View style={[styles.disc, { backgroundColor: colors.surface }]}>
            <TeamLogo logoUrl={team.logo_url} size={80} />
          </View>
          <Text style={[styles.name, { color: colors.textOnDark }]}>{team.name}</Text>
          {standing ? (
            <View style={[styles.rankPill, { backgroundColor: colors.primary }]}>
              <Text style={[styles.rankText, { color: colors.charcoal }]}>
                {tr('المركز {0}', [standing.rank])}
                {standing.group ? ` · ${standing.group}` : ''}
              </Text>
            </View>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              onPress={onToggleFollow}
              disabled={toggleFollow.isPending}
              accessibilityRole="button"
              accessibilityLabel={following ? tr('إلغاء متابعة الفريق') : tr('متابعة الفريق')}
              accessibilityState={{ selected: following, busy: toggleFollow.isPending }}
              style={({ pressed }) => [
                styles.followBtn,
                { backgroundColor: following ? 'transparent' : colors.primary, borderColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {following ? <Check size={16} color={colors.primary} /> : <Bell size={16} color={colors.charcoal} />}
              <Text style={[styles.followText, { color: following ? colors.primary : colors.charcoal }]}>
                {following ? tr('تتابعه') : isAuthenticated ? tr('متابعة الفريق') : tr('سجّل لمتابعته')}
              </Text>
            </Pressable>
            <Pressable
              onPress={onShare}
              accessibilityRole="button"
              accessibilityLabel={tr('مشاركة الفريق')}
              style={({ pressed }) => [styles.iconBtn, { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            >
              <Share2 size={18} color={colors.primary} />
            </Pressable>
          </View>
          {following ? (
            <Text style={[styles.hint, { color: colors.textOnDark }]}>{tr(tr('ستصلك إشعارات عن مباريات هذا الفريق'))}</Text>
          ) : null}
        </View>

        {teamData?.team.description ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.body, { color: colors.text }]}>{teamData.team.description}</Text>
          </View>
        ) : null}

        {/* Figures for this tournament */}
        {figures ? (
          <>
            <View style={styles.grid}>
              <FigureTile label={tr('النقاط')} value={figures.points} accent />
              <FigureTile label={tr('المباريات')} value={figures.played} />
              <FigureTile label={tr('فوز')} value={figures.wins} />
              <FigureTile label={tr('تعادل')} value={figures.draws} />
              <FigureTile label={tr('خسارة')} value={figures.losses} />
              <FigureTile label={tr('الأهداف')} value={figures.goalsFor !== null && figures.goalsAgainst !== null ? `${figures.goalsFor} : ${figures.goalsAgainst}` : null} />
            </View>
            {form.length > 0 ? (
              <View style={styles.formRow}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{tr(tr('آخر النتائج'))}</Text>
                <View style={styles.formChips}>
                  {form.slice(-5).map((f, i) => (
                    <View
                      key={`${f}-${i}`}
                      style={[styles.formChip, { backgroundColor: f === 'W' ? colors.primary : f === 'D' ? colors.bgMuted : colors.charcoal }]}
                    >
                      <Text style={[styles.formText, { color: f === 'W' ? colors.charcoal : f === 'D' ? colors.text : colors.textOnDark }]}>
                        {f === 'W' ? tr('ف') : f === 'D' ? tr('ت') : tr('خ')}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : null}

        {info.length > 0 ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {info.map((item) => {
              const Icon = item.icon;
              return (
                <View key={item.label} style={styles.infoRow}>
                  <View style={[styles.infoIcon, { backgroundColor: colors.primary }]}>
                    <Icon size={14} color={colors.charcoal} />
                  </View>
                  <Text style={[styles.infoLabel, { color: colors.textMuted }]}>{item.label}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]} numberOfLines={1}>{item.value}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {announcements.length > 0 ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('إعلانات الفريق'))}</Text>
            </View>
            <View style={styles.announcements}>
              {announcements.map((a) => (
                <View key={a.id} style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {a.title ? <Text style={[styles.annTitle, { color: colors.text }]}>{a.title}</Text> : null}
                  {a.message ? <Text style={[styles.body, { color: colors.textMuted }]}>{a.message}</Text> : null}
                </View>
              ))}
            </View>
          </>
        ) : null}

        {/* Upcoming matches */}
        {upcoming.length > 0 ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('المباريات القادمة'))}</Text>
            </View>
            <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {upcoming.map((m) => (
                <View key={m.id} style={[styles.matchRow, { borderTopColor: colors.border }]}>
                  <MiniTeam name={m.home_team?.name} logo={m.home_team?.logo_url} />
                  <View style={[styles.scoreBox, { backgroundColor: colors.bgMuted }]}>
                    <Text style={[styles.whenText, { color: colors.text }]}>{formatWhen(m.started_at)}</Text>
                  </View>
                  <MiniTeam name={m.away_team?.name} logo={m.away_team?.logo_url} end />
                </View>
              ))}
            </View>
          </>
        ) : null}

        {/* Recent matches with both crests */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('آخر المباريات'))}</Text>
          <Pressable
            onPress={() => router.push(`/(public)/tournaments/${tournamentId}/matches` as never)}
            accessibilityRole="button"
            style={styles.textBtn}
          >
            <Text style={[styles.textBtnLabel, { color: colors.text }]}>{tr(tr('كل المباريات'))}</Text>
          </Pressable>
        </View>
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {recent.length === 0 ? (
            <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('لا توجد نتائج مسجلة بعد'))}</Text>
          ) : (
            recent.map((m) => {
              return (
                <View key={m.id} style={[styles.matchRow, { borderTopColor: colors.border }]}>
                  <MiniTeam name={m.home_team?.name} logo={m.home_team?.logo_url} />
                  <View style={[styles.scoreBox, { backgroundColor: colors.bgMuted }]}>
                    <Text style={[styles.score, { color: colors.text }]}>
                      {m.home_score ?? '—'} - {m.away_score ?? '—'}
                    </Text>
                  </View>
                  <MiniTeam name={m.away_team?.name} logo={m.away_team?.logo_url} end />
                </View>
              );
            })
          )}
        </View>

        {/* Squad */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{tr(tr('اللاعبون'))}</Text>
          <Text style={[styles.count, { color: colors.textMuted }]}>{squad.length}</Text>
        </View>
        {squad.length === 0 ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.muted, { color: colors.textMuted }]}>{tr(tr('لم تُضف قائمة اللاعبين بعد'))}</Text>
          </View>
        ) : (
          <View style={styles.squadGrid}>
            {squad.map((p) => (
              <View key={p.id} style={[styles.player, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.number, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.numberText, { color: colors.charcoal }]}>{p.number ?? '—'}</Text>
                </View>
                <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>{p.name}</Text>
                {p.position ? (
                  <Text style={[styles.playerPos, { color: colors.textMuted }]} numberOfLines={1}>
                    {POSITIONS[p.position.toLowerCase()] ?? p.position}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function FigureTile({ label, value, accent }: { label: string; value: number | string | null; accent?: boolean }): React.JSX.Element | null {
  const { colors } = useTheme();
  if (value === null || value === undefined) return null;
  return (
    <View style={[styles.tile, { backgroundColor: accent ? colors.primary : colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.tileValue, { color: accent ? colors.charcoal : colors.text }]}>{value}</Text>
      <Text style={[styles.tileLabel, { color: accent ? colors.charcoal : colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function MiniTeam({ name, logo, end }: { name?: string | null; logo?: string | null; end?: boolean }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.miniTeam, end && styles.miniTeamEnd]}>
      <TeamLogo logoUrl={logo} size={30} />
      <Text style={[styles.miniName, { color: colors.text }]} numberOfLines={1}>{name ?? '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  muted: { fontSize: 13, fontFamily: fontFamily.regular, textAlign: 'center' },
  body: { fontSize: 14, fontFamily: fontFamily.regular, lineHeight: 22, textAlign: 'right' },
  textBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  textBtnLabel: { fontSize: 13, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },

  hero: { borderRadius: 22, padding: 20, alignItems: 'center', gap: 10 },
  disc: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 22, fontFamily: fontFamily.black, textAlign: 'center' },
  rankPill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  rankText: { fontSize: 12, fontFamily: fontFamily.extrabold },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  followBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  followText: { fontSize: 14, fontFamily: fontFamily.black },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 12, fontFamily: fontFamily.semibold, textAlign: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '31.5%', flexGrow: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  tileValue: { fontSize: 20, fontFamily: fontFamily.black },
  tileLabel: { fontSize: 11, fontFamily: fontFamily.semibold },

  formRow: { gap: 8 },
  sectionLabel: { fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right' },
  formChips: { flexDirection: 'row', gap: 6 },
  formChip: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  formText: { fontSize: 12, fontFamily: fontFamily.black },

  panel: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  infoIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: 12, fontFamily: fontFamily.semibold, width: 70 },
  infoValue: { flex: 1, fontSize: 13, fontFamily: fontFamily.extrabold, textAlign: 'right' },

  announcements: { gap: 8 },
  annTitle: { fontSize: 14, fontFamily: fontFamily.black, textAlign: 'right' },

  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginTop: 6 },
  sectionTitle: { fontSize: 17, fontFamily: fontFamily.black },
  count: { fontSize: 13, fontFamily: fontFamily.bold },

  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1 },
  miniTeam: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniTeamEnd: { flexDirection: 'row-reverse' },
  miniName: { flex: 1, fontSize: 12, fontFamily: fontFamily.bold, textAlign: 'right' },
  scoreBox: { minWidth: 64, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, alignItems: 'center' },
  score: { fontSize: 15, fontFamily: fontFamily.black },
  whenText: { fontSize: 11, fontFamily: fontFamily.extrabold },

  squadGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  player: { width: '48.5%', flexGrow: 1, borderRadius: 14, borderWidth: 1, padding: 12, gap: 4, alignItems: 'flex-end' },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 13, fontFamily: fontFamily.black },
  playerName: { fontSize: 14, fontFamily: fontFamily.extrabold, textAlign: 'right', alignSelf: 'stretch' },
  playerPos: { fontSize: 11, fontFamily: fontFamily.semibold, textAlign: 'right', alignSelf: 'stretch' },
});
