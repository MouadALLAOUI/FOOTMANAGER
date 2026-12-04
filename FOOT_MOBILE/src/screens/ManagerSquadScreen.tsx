import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import { Filter, MoreVertical, Shield, UserPlus, Users, X, Shirt, CircleDot, Goal, Search } from '@/components/icons';

import { useAuth } from '@/auth/AuthProvider';
import { useAssignCaptain, useTeamMembers, useTeamProfile } from '@/api/managerTeam';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { persistentStorage } from '@/services/storage/persistent-storage';

// ── Preset Team Logos Map ──────────────────────────────────────────
const PRESET_LOGOS: Record<number, ImageSourcePropType> = {
  1: require('../../assets/preset-team-logo-1.png'),
  2: require('../../assets/preset-team-logo-2.png'),
  3: require('../../assets/preset-team-logo-3.png'),
  4: require('../../assets/preset-team-logo-4.png'),
  5: require('../../assets/preset-team-logo-5.png'),
  6: require('../../assets/preset-team-logo-6.png'),
};

// ── Football Jersey SVG Badge ──────────────────────────────────────
function JerseyBadge({
  number,
  isGoalkeeper = false,
}: {
  number: number | string;
  isGoalkeeper?: boolean;
}) {
  const fillColor = isGoalkeeper ? '#EAB308' : '#A8FF24';
  const strokeColor = isGoalkeeper ? '#CA8A04' : '#101418';
  const textColor = '#101418';

  return (
    <View style={styles.jerseyBadgeWrap}>
      <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 3 L9 5 C10 6 14 6 15 5 L18 3 L22 8 L19 10 L19 21 L5 21 L5 10 L2 8 Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <Path
          d="M9 5 C10 8 14 8 15 5"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </Svg>
      <Text style={[styles.jerseyBadgeNumber, { color: textColor }]}>
        {number}
      </Text>
    </View>
  );
}

// ── Position ─────────────────────────────────────────────────────────
type PosKey = 'gk' | 'def' | 'mid' | 'fwd';

function posKey(position?: string | null): PosKey | null {
  const norm = (position || '').toLowerCase();
  if (/gk|goal|حارس/.test(norm)) return 'gk';
  if (/def|مدافع|^(cb|lb|rb)$/.test(norm)) return 'def';
  if (/mid|وسط|^(cm|cdm|cam)$/.test(norm)) return 'mid';
  if (/forward|fwd|مهاجم|^(st|w)$/.test(norm)) return 'fwd';
  return null;
}

function PositionPill({ position }: { position?: string | null }) {
  const key = posKey(position);
  if (!key) return null;

  if (key === 'gk') {
    return (
      <View style={[styles.positionPill, styles.posPillGk]}>
        <Shirt size={12} color="#B45309" />
        <Text style={[styles.posPillText, styles.posTextGk]}>حارس مرمى</Text>
      </View>
    );
  }

  if (key === 'def') {
    return (
      <View style={[styles.positionPill, styles.posPillDef]}>
        <Shield size={12} color="#0369A1" />
        <Text style={[styles.posPillText, styles.posTextDef]}>مدافع</Text>
      </View>
    );
  }

  if (key === 'mid') {
    return (
      <View style={[styles.positionPill, styles.posPillMid]}>
        <CircleDot size={12} color="#4B5563" />
        <Text style={[styles.posPillText, styles.posTextMid]}>وسط</Text>
      </View>
    );
  }

  return (
    <View style={[styles.positionPill, styles.posPillFwd]}>
      <Goal size={12} color="#15803D" />
      <Text style={[styles.posPillText, styles.posTextFwd]}>مهاجم</Text>
    </View>
  );
}

export default function ManagerSquadScreen(): React.JSX.Element {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  // Queries
  const { data: teamData, refetch: refetchProfile } = useTeamProfile();
  const { data: squadData, isLoading, isError, error, refetch: refetchMembers } = useTeamMembers();
  const assignCaptain = useAssignCaptain();

  // Local UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPosition, setFilterPosition] = useState<string | null>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Cached Setup Fallbacks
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
        }>('manager.pendingAdditionalInfo') ?? {}
      );
    } catch {
      return {};
    }
  });

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([refreshUser(), refetchProfile(), refetchMembers()]);
    } catch {
      // ignore network errors
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refetchProfile, refetchMembers]);

  // Derived Team Info
  const teamName: string = useMemo(() => {
    if (teamData?.team?.name) return teamData.team.name;
    if (step1Data.name?.trim()) return step1Data.name.trim();
    if (typeof user?.team?.name === 'string') return user.team.name;
    return 'فريقي';
  }, [teamData, step1Data, user]);

  const teamCategory: string = useMemo(() => {
    if (teamData?.team?.category) return teamData.team.category;
    if (step3Data.category?.trim()) return step3Data.category.trim();
    return 'فريق كرة قدم';
  }, [teamData, step3Data]);

  const teamLogoSource: ImageSourcePropType = useMemo(() => {
    if (teamData?.team?.logo_url) {
      return { uri: teamData.team.logo_url };
    }
    if (step1Data.logoUri) {
      return { uri: step1Data.logoUri };
    }
    const pid = step1Data.presetId ?? 1;
    return PRESET_LOGOS[pid] ?? PRESET_LOGOS[1];
  }, [teamData, step1Data]);


  const playersList = useMemo(
    () => (squadData?.players ?? []).map((p) => ({ ...p, pos: posKey(p.position || p.preferred_position) })),
    [squadData],
  );

  // Filtered Players
  const filteredPlayers = useMemo(() => {
    return playersList.filter((p) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(p.number ?? '').includes(searchQuery);

      const matchesFilter = !filterPosition || p.pos === filterPosition;

      return matchesSearch && matchesFilter;
    });
  }, [playersList, searchQuery, filterPosition]);

  const totalPlayersCount = squadData ? playersList.length : '—';

  // More Actions Handler
  const handlePlayerActions = (playerId: number, playerName: string) => {
    Alert.alert(
      `إجراءات اللاعب: ${playerName}`,
      'اختر الإجراء المطلوب:',
      [
        {
          text: 'عرض الملف الشخصي',
          onPress: () => router.push(`/(manager)/team/${playerId}`),
        },
        {
          text: 'تعيين كقائد الفريق',
          onPress: () =>
            assignCaptain.mutate(playerId, {
              onSuccess: () => Alert.alert('تم التعيين', `تم تعيين ${playerName} قائداً للفريق.`),
              onError: (e) => Alert.alert('تعذر التعيين', (e as { message?: string }).message ?? 'حاول مرة أخرى.'),
            }),
        },
        { text: 'إلغاء', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 6, paddingBottom: 96 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#101418']} />
        }
      >
        {/* ─── B. Screen Title Block ─── */}
        <View style={styles.screenTitleRow}>
          {/* Title & Subtitle */}
          <View style={styles.screenTitleTexts}>
            <View style={styles.titleWithIcon}>
              <Users size={24} color="#101418" />
              <Text style={styles.screenTitleText}>إدارة الفريق</Text>
            </View>
            <Text style={styles.screenSubtitleText}>إدارة لاعبي فريقك وبياناتهم</Text>
          </View>
        </View>

        {/* ─── C. Team Identity Card ─── */}
        <View style={styles.teamIdentityCard}>
          {/* Main Info (Left) */}
          <View style={styles.teamCardMain}>
            <Image source={teamLogoSource} style={styles.teamLogoImg} resizeMode="contain" />
            <View style={styles.teamTextsWrap}>
              <Text style={styles.teamNameTitle} numberOfLines={2}>
                {teamName}
              </Text>
              <Text style={styles.teamCategorySubtitle}>{teamCategory}</Text>
            </View>
          </View>

          {/* Player Count Cell (Right) */}
          <View style={styles.teamCardCountCell}>
            <Users size={26} color="#101418" />
            <Text style={styles.countCellLabel}>عدد اللاعبين</Text>
            <Text style={styles.countCellValue}>{totalPlayersCount}</Text>
          </View>
        </View>

        {/* ─── E. Search and Filter Bar ─── */}
        <View style={styles.searchFilterRow}>
          {/* Filter Button (Left) */}
          <Pressable
            onPress={() => setShowFilterModal(true)}
            style={({ pressed }) => [
              styles.filterBtn,
              filterPosition && styles.filterBtnActive,
              pressed && styles.btnPressed,
            ]}
          >
            <Filter size={20} color="#101418" />
          </Pressable>

          {/* Search Input (Right) */}
          <View style={styles.searchBar}>
            <TextInput
              style={styles.searchInput}
              placeholder="البحث عن لاعب (الاسم أو الرقم)..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              textAlign="right"
            />
            <Search size={18} color="#94A3B8" />
          </View>
        </View>

        {/* ─── F. Player List ─── */}
          <View style={styles.playersListWrap}>
            {isLoading ? (
              <Loading variant="inline" />
            ) : isError && !squadData ? (
              <ErrorState error={error} onRetry={() => void refetchMembers()} />
            ) : filteredPlayers.length > 0 ? (
              filteredPlayers.map((player) => (
                <View key={player.id} style={styles.playerCard}>
                  <Pressable
                    onPress={() => router.push(`/(manager)/team/${player.id}`)}
                    style={styles.playerCardRight}
                  >
                    <Avatar uri={player.avatar_url} name={player.name} size="md" />
                    <View style={styles.playerInfoCol}>
                      <Text style={styles.playerNameTitle} numberOfLines={1}>{player.name}</Text>
                      <PositionPill position={player.pos} />
                    </View>
                    <JerseyBadge number={player.number ?? '—'} isGoalkeeper={player.pos === 'gk'} />
                  </Pressable>
                  <Pressable
                    onPress={() => handlePlayerActions(player.id, player.name)}
                    style={styles.moreActionsBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`إجراءات ${player.name}`}
                    hitSlop={8}
                  >
                    <MoreVertical size={18} color="#64748B" />
                  </Pressable>
                </View>
              ))
            ) : (
              <View style={styles.emptySquadCard}>
                <Users size={36} color="#94A3B8" />
                <Text style={styles.emptySquadTitle}>
                  {searchQuery ? 'لا توجد نتائج مطابقة للبحث' : 'لا يوجد لاعبين مضافين حالياً'}
                </Text>
                <Text style={styles.emptySquadSubtitle}>
                  {searchQuery
                    ? 'جرب البحث برقم أو اسم آخر'
                    : 'ابدأ بإضافة لاعبي فريقك لتنظيم التشكيلة'}
                </Text>
              </View>
            )}
          </View>

        {/* ─── G. Add Player Big Button ─── */}
        <Pressable
          onPress={() => router.push('/(manager)/team/add-player')}
          style={({ pressed }) => [styles.addPlayerBigBtn, pressed && styles.btnPressed]}
        >
          <Text style={styles.addPlayerBigBtnText}>إضافة لاعب جديد</Text>
          <UserPlus size={22} color="#101418" strokeWidth={2.5} />
        </Pressable>
      </ScrollView>

      {/* Filter Modal */}
      <Modal visible={showFilterModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.filterModalCard}>
            <View style={styles.filterModalHeader}>
              <Pressable onPress={() => setShowFilterModal(false)}>
                <X size={20} color="#64748B" />
              </Pressable>
              <Text style={styles.filterModalTitle}>تصفية حسب المركز</Text>
            </View>

            <View style={styles.filterOptionsCol}>
              <Pressable
                onPress={() => {
                  setFilterPosition(null);
                  setShowFilterModal(false);
                }}
                style={[
                  styles.filterOptionBtn,
                  filterPosition === null && styles.filterOptionBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPosition === null && styles.filterOptionTextActive,
                  ]}
                >
                  جميع المراكز (الكل)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setFilterPosition('fwd');
                  setShowFilterModal(false);
                }}
                style={[
                  styles.filterOptionBtn,
                  filterPosition === 'fwd' && styles.filterOptionBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPosition === 'fwd' && styles.filterOptionTextActive,
                  ]}
                >
                  خط الهجوم (مهاجم)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setFilterPosition('mid');
                  setShowFilterModal(false);
                }}
                style={[
                  styles.filterOptionBtn,
                  filterPosition === 'mid' && styles.filterOptionBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPosition === 'mid' && styles.filterOptionTextActive,
                  ]}
                >
                  خط الوسط
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setFilterPosition('def');
                  setShowFilterModal(false);
                }}
                style={[
                  styles.filterOptionBtn,
                  filterPosition === 'def' && styles.filterOptionBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPosition === 'def' && styles.filterOptionTextActive,
                  ]}
                >
                  خط الدفاع
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setFilterPosition('gk');
                  setShowFilterModal(false);
                }}
                style={[
                  styles.filterOptionBtn,
                  filterPosition === 'gk' && styles.filterOptionBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPosition === 'gk' && styles.filterOptionTextActive,
                  ]}
                >
                  حراسة المرمى
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Stylesheet ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F2F4F5',
  },
  scrollContent: {
    paddingHorizontal: 16,
  },

  // ── A. Header ──

  // ── B. Screen Title ──
  screenTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  screenTitleTexts: {
    alignItems: 'flex-end',
  },
  titleWithIcon: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  screenTitleText: {
    fontSize: 21,
    fontWeight: '900',
    color: '#0B192C',
    textAlign: 'right',
  },
  screenSubtitleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    textAlign: 'right',
  },

  // ── C. Team Identity Card ──
  teamIdentityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  teamCardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  teamLogoImg: {
    width: 62,
    height: 62,
  },
  teamTextsWrap: {
    flex: 1,
    alignItems: 'flex-start',
  },
  teamNameTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0B192C',
    textAlign: 'left',
  },
  teamCategorySubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    textAlign: 'left',
  },
  teamCardCountCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#F1F5F9',
    paddingLeft: 14,
    minWidth: 80,
  },
  countCellLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  countCellValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0B192C',
    marginTop: 1,
  },

  // ── D. Player Management Tabs ──

  // ── E. Search and Filter Bar ──
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  filterBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#00875A',
  },
  searchBar: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0B192C',
    paddingRight: 8,
  },

  // ── F. Player List ──
  playersListWrap: {
    gap: 10,
    marginBottom: 14,
  },
  playerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  moreActionsBtn: {
    padding: 4,
  },
  positionPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  posPillFwd: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  posTextFwd: {
    color: '#166534',
  },
  posPillMid: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  posTextMid: {
    color: '#166534',
  },
  posPillDef: {
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  posTextDef: {
    color: '#0369A1',
  },
  posPillGk: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  posTextGk: {
    color: '#92400E',
  },
  posPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  playerCardRight: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playerInfoCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 4,
  },
  playerNameTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0B192C',
    textAlign: 'right',
  },
  jerseyBadgeWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  jerseyBadgeNumber: {
    position: 'absolute',
    top: 10,
    fontSize: 10.5,
    fontWeight: '900',
    textAlign: 'center',
  },

  // ── G. Add Player Big Button ──
  addPlayerBigBtn: {
    backgroundColor: '#A8FF24',
    borderRadius: 16,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#00875A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 16,
  },
  addPlayerBigBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#101418',
  },

  // Empty State
  emptySquadCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptySquadTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B192C',
    marginTop: 10,
    textAlign: 'center',
  },
  emptySquadSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },

  // Filter Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  filterModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  filterModalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0B192C',
  },
  filterOptionsCol: {
    gap: 8,
  },
  filterOptionBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'flex-end',
  },
  filterOptionBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#00875A',
  },
  filterOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  filterOptionTextActive: {
    color: '#00875A',
    fontWeight: '900',
  },

  // Helper
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
