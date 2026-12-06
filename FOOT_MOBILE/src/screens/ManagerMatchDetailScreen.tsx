import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal as RNModal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import * as Linking from 'expo-linking';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Flame,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  Shield,
  Swords,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  X,
} from '@/components/icons';

import {
  useAcceptMatchRequest,
  useCancelMatchRequest,
  useConfirmChallengeProposal,
  useConfirmScore,
  useDeleteOpenMatchRequest,
  useDisputeScore,
  useManagerMatchDetail,
  useMatchApplicants,
  useMatchChallengeProposals,
  useRespondToApplication,
  useRespondToChallenge,
  useStartMatch,
  useSubmitScore,
} from '@/api/managerMatches';
import { getApiErrorMessage } from '@/api/errors';
import { useAuth } from '@/auth/AuthProvider';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ManagerPageTitle } from '@/components/ui/ManagerFloatingHeader';
import { useToast } from '@/components/ui/Toast';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

function getStatusBanner(status?: string | null): { label: string; bg: string; fg: string } {
  switch (status) {
    case 'live':
    case 'in_progress':
      return { label: tr('مباشر الآن'), bg: '#FEE2E2', fg: '#DC2626' };
    case 'accepted':
    case 'matched':
      return { label: tr('مباراة مؤكدة'), bg: '#DCFCE7', fg: '#101418' };
    case 'open':
      return { label: tr('تنتظر الخصم'), bg: '#FEF3C7', fg: '#D97706' };
    case 'completed':
      return { label: tr('مباراة منتهية'), bg: '#EAF7FF', fg: '#0284C7' };
    case 'cancelled':
    case 'declined':
      return { label: tr('ملغاة'), bg: '#F1F5F9', fg: '#64748B' };
    default:
      return { label: status ?? tr('مباراة'), bg: '#F1F5F9', fg: '#475569' };
  }
}

export default function ManagerMatchDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();

  const matchId = Array.isArray(id) ? id[0] : id;

  const { match, isLoading, isError, error, refetch } = useManagerMatchDetail(matchId);
  const applicantsQuery = useMatchApplicants(matchId);

  const myTeamId = user?.team?.id;
  const isHost = Boolean(match && myTeamId && Number(match.host_team_id) === Number(myTeamId));
  const isTargetOfDirectChallenge = Boolean(
    match &&
      myTeamId &&
      match.type === 'direct_challenge' &&
      Number(match.target_team_id) === Number(myTeamId),
  );

  const proposalsQuery = useMatchChallengeProposals(
    matchId,
    Boolean(isHost && match?.status === 'open'),
  );

  // Mutations
  const respondAppMutation = useRespondToApplication();
  const acceptMatchMutation = useAcceptMatchRequest();
  const respondChallengeMutation = useRespondToChallenge();
  const confirmProposalMutation = useConfirmChallengeProposal();
  const deleteOpenMutation = useDeleteOpenMatchRequest();
  const cancelMatchMutation = useCancelMatchRequest();
  const startMutation = useStartMatch();
  const submitScoreMutation = useSubmitScore();
  const confirmScoreMutation = useConfirmScore();
  const disputeScoreMutation = useDisputeScore();

  // Dialog & Modal states
  const [startOpen, setStartOpen] = useState(false);
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [confirmScoreOpen, setConfirmScoreOpen] = useState(false);
  const [disputeScoreOpen, setDisputeScoreOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(tr('تعذر الحضور لظروف طارئة'));
  const [hostScoreInput, setHostScoreInput] = useState('');
  const [oppScoreInput, setOppScoreInput] = useState('');

  const status = match?.status;
  const isLiveOrFinished = status === 'live' || status === 'completed';
  const isFinished = status === 'completed';
  const canStart = isHost && (status === 'open' || status === 'accepted');
  const scoreStatus = match?.score_status;

  const applicants = useMemo(
    () => applicantsQuery.data?.applications ?? [],
    [applicantsQuery.data],
  );
  const pendingApplicants = useMemo(
    () => applicants.filter((a) => a.status === 'pending'),
    [applicants],
  );
  const joinedPlayers = useMemo(
    () => applicants.filter((a) => a.status === 'accepted'),
    [applicants],
  );
  const pendingProposals = useMemo(
    () => (proposalsQuery.data?.proposals ?? []).filter((p) => p.status === 'pending'),
    [proposalsQuery.data],
  );

  const resetScores = useCallback(() => {
    setHostScoreInput(String(match?.host_score ?? '0'));
    setOppScoreInput(String(match?.opponent_score ?? '0'));
  }, [match?.host_score, match?.opponent_score]);

  const handleShareChallenge = async () => {
    if (!match) return;
    const tokenOrId = match.invitation_token || match.id;
    const url = `https://ajn9essro.com/challenge/${tokenOrId}`;
    const hostName = match.host_team?.name ?? tr('فريقنا');
    const venueName = match.stadium?.name ?? match.custom_terrain_name ?? tr('ملعب كرة القدم');
    const message = tr('⚽🔥 تحدي مباراة ودية من فريق "{0}" على منصة أجي نقصرو!\n🏟️ الملعب: {1}\nاقبل التحدي من هنا:\n{2}', [hostName, venueName, url]);

    const waUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
    const canOpenWa = await Linking.canOpenURL(waUrl).catch(() => false);
    if (canOpenWa) {
      await Linking.openURL(waUrl);
    } else {
      await Share.share({ message });
    }
  };

  const handleAcceptOpenMatch = async () => {
    if (!match) return;
    try {
      const res = await acceptMatchMutation.mutateAsync({ id: match.id });
      toast.show(res.message || tr('تم قبول التحدي وتأكيد المباراة!'), 'success');
      await refetch();
    } catch (err) {
      Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
    }
  };

  const handleRespondDirectChallenge = async (action: 'accept' | 'decline') => {
    if (!match) return;
    try {
      const res = await respondChallengeMutation.mutateAsync({ id: match.id, action });
      toast.show(res.message || tr('تم تحديث حالة التحدي'), 'success');
      await refetch();
    } catch (err) {
      Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
    }
  };

  const handleConfirmProposal = async (proposalId: number) => {
    if (!match) return;
    try {
      const res = await confirmProposalMutation.mutateAsync({
        matchId: match.id,
        proposalId,
      });
      toast.show(res.message || tr('تم تأكيد الفريق المنافس بنجاح!'), 'success');
      await refetch();
      await proposalsQuery.refetch();
    } catch (err) {
      Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
    }
  };

  const handleCancelOrDeleteMatch = async () => {
    if (!match) return;
    try {
      if (match.status === 'open' && isHost) {
        const res = await deleteOpenMutation.mutateAsync(match.id);
        setCancelModalOpen(false);
        toast.show(res.message || tr('تم إلغاء طلب المباراة بنجاح'), 'success');
        router.back();
      } else {
        const res = await cancelMatchMutation.mutateAsync({
          id: match.id,
          reason: cancelReason.trim() || tr('إلغاء بطلب من مسير الفريق'),
        });
        setCancelModalOpen(false);
        toast.show(res.message || tr('تم إلغاء المباراة بنجاح'), 'success');
        await refetch();
      }
    } catch (err) {
      setCancelModalOpen(false);
      Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
    }
  };

  const handleRespondApplicant = (applicationId: number, action: 'accept' | 'decline') => {
    respondAppMutation.mutate(
      { applicationId, action },
      {
        onSuccess: (res) => {
          toast.show(res.message || (action === 'accept' ? tr('تم قبول اللاعب') : tr('تم رفض الطلب')), 'success');
          void applicantsQuery.refetch();
        },
        onError: (err) => {
          Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
        },
      },
    );
  };

  const handleStart = () => {
    if (!match) return;
    startMutation.mutate(match.id, {
      onSuccess: (res) => {
        setStartOpen(false);
        toast.show(res.message || tr('بدأت المباراة بنجاح!'), 'success');
        void refetch();
      },
      onError: (err) => {
        setStartOpen(false);
        Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
      },
    });
  };

  const handleSubmitScore = () => {
    if (!match) return;
    const payload = {
      host_score: Number(hostScoreInput) || 0,
      opponent_score: Number(oppScoreInput) || 0,
    };
    submitScoreMutation.mutate(
      { id: match.id, payload },
      {
        onSuccess: (res) => {
          setScoreModalOpen(false);
          toast.show(res.message || tr('تم إرسال النتيجة بنجاح'), 'success');
          void refetch();
        },
        onError: (err) => {
          Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
        },
      },
    );
  };

  const handleConfirmScore = () => {
    if (!match) return;
    confirmScoreMutation.mutate(match.id, {
      onSuccess: (res) => {
        setConfirmScoreOpen(false);
        toast.show(res.message || tr('تم تأكيد النتيجة بنجاح'), 'success');
        void refetch();
      },
      onError: (err) => {
        setConfirmScoreOpen(false);
        Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
      },
    });
  };

  const handleDisputeScore = () => {
    if (!match) return;
    disputeScoreMutation.mutate(match.id, {
      onSuccess: (res) => {
        setDisputeScoreOpen(false);
        toast.show(res.message || tr('تم تسجيل الاعتراض على النتيجة'), 'info');
        void refetch();
      },
      onError: (err) => {
        setDisputeScoreOpen(false);
        Alert.alert(tr('تنبيه'), getApiErrorMessage(err));
      },
    });
  };

  const formattedDate = match?.match_datetime
    ? new Date(match.match_datetime).toLocaleDateString('ar-MA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : tr('غير محدد');

  const formattedTime = match?.match_datetime
    ? new Date(match.match_datetime).toLocaleTimeString('ar-MA', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  const hostName = match?.host_team?.name ?? tr('الفريق المنظم');
  const awayName =
    match?.opponent_team?.name ??
    match?.guest_team_name ??
    match?.target_team?.name ??
    tr('بانتظار الخصم');
  const hostLogo = resolveImageUrl(match?.host_team?.logo_url);
  const awayLogo = resolveImageUrl(
    match?.opponent_team?.logo_url ?? match?.target_team?.logo_url,
  );
  const venue = match?.stadium?.name ?? match?.custom_terrain_name ?? tr('ملعب محلي');
  const city = match?.stadium?.city ?? match?.host_team?.city ?? '';
  const statusInfo = getStatusBanner(status);

  return (
    <View style={styles.screenBg}>
      <View style={[styles.safeContainer]}>
                <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <ManagerPageTitle
            title={tr('تفاصيل المباراة')}
            subtitle={tr('إدارة المواجهة، النتيجة، وطلبات اللاعبين')}
            icon={<Trophy size={20} color="#101418" />}
          />

          {isLoading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator size="large" color="#101418" />
              <Text style={styles.stateTitle}>{tr(tr('جاري تحميل تفاصيل المباراة...'))}</Text>
            </View>
          ) : isError || !match ? (
            <View style={styles.stateCard}>
              <AlertTriangle size={36} color="#DC2626" />
              <Text style={styles.stateTitle}>{tr(tr('تعذر تحميل المباراة'))}</Text>
              <Text style={styles.stateSubtitle}>
                {error ? getApiErrorMessage(error) : tr('يرجى التحقق من الاتصال والمحاولة مجدداً.')}
              </Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => void refetch()}>
                <Text style={styles.retryBtnText}>{tr(tr('إعادة المحاولة'))}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* ─── A. VS Matchup Hero Card ─── */}
              <View style={styles.heroCard}>
                <View style={styles.heroTopStrip}>
                  <View style={styles.formatPill}>
                    <Swords size={14} color="#101418" />
                    <Text style={styles.formatPillText}>
                      {(match.player_format || '7v7').toUpperCase()}
                    </Text>
                  </View>

                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: statusInfo.fg }]}>
                      {statusInfo.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.vsMatchupRow}>
                  {/* Host Team (Right in RTL) */}
                  <View style={styles.teamCol}>
                    {hostLogo ? (
                      <Image source={{ uri: hostLogo }} style={styles.teamLogo} resizeMode="cover" />
                    ) : (
                      <View style={[styles.teamShield, { backgroundColor: '#A8FF24' }]}>
                        <Shield size={26} color="#FFFFFF" />
                      </View>
                    )}
                    <Text style={styles.teamNameText} numberOfLines={2}>
                      {hostName}
                    </Text>
                    <Text style={styles.teamRoleText}>{tr(tr('الفريق المنظم'))}</Text>
                  </View>

                  {/* Score or VS */}
                  <View style={styles.vsCenterCol}>
                    {isLiveOrFinished || (match.host_score != null && match.opponent_score != null) ? (
                      <View style={styles.scoreBoardBox}>
                        <Text style={styles.scoreBoardText}>
                          {match.host_score ?? 0} - {match.opponent_score ?? 0}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.vsCircle}>
                        <Text style={styles.vsCircleText}>VS</Text>
                      </View>
                    )}
                    {scoreStatus === 'pending_confirmation' && (
                      <View style={styles.pendingScorePill}>
                        <Text style={styles.pendingScorePillText}>{tr(tr('بانتظار تأكيد النتيجة'))}</Text>
                      </View>
                    )}
                  </View>

                  {/* Opponent Team (Left in RTL) */}
                  <View style={styles.teamCol}>
                    {awayLogo ? (
                      <Image source={{ uri: awayLogo }} style={styles.teamLogo} resizeMode="cover" />
                    ) : (
                      <View
                        style={[
                          styles.teamShield,
                          {
                            backgroundColor:
                              match.opponent_team_id || match.is_guest ? '#0284C7' : '#CBD5E1',
                          },
                        ]}
                      >
                        <Shield size={26} color="#FFFFFF" />
                      </View>
                    )}
                    <Text style={styles.teamNameText} numberOfLines={2}>
                      {awayName}
                    </Text>
                    <Text style={styles.teamRoleText}>{tr(tr('الفريق المنافس'))}</Text>
                  </View>
                </View>

                {/* Primary Actions inside Hero Card */}
                {status === 'open' && !isHost && (
                  <View style={styles.heroActionsWrap}>
                    {isTargetOfDirectChallenge ? (
                      <View style={styles.directRespondRow}>
                        <TouchableOpacity
                          style={styles.declineChallengeBtn}
                          onPress={() => void handleRespondDirectChallenge('decline')}
                          disabled={respondChallengeMutation.isPending}
                        >
                          <X size={18} color="#DC2626" />
                          <Text style={styles.declineChallengeBtnText}>{tr(tr('رفض التحدي'))}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.acceptChallengeBtn}
                          onPress={() => void handleRespondDirectChallenge('accept')}
                          disabled={respondChallengeMutation.isPending}
                        >
                          <Check size={18} color="#FFFFFF" />
                          <Text style={styles.acceptChallengeBtnText}>{tr(tr('قبول التحدي المباشر'))}</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.acceptChallengeBtnFull}
                        onPress={() => void handleAcceptOpenMatch()}
                        disabled={acceptMatchMutation.isPending}
                      >
                        <Flame size={20} color="#FFFFFF" />
                        <Text style={styles.acceptChallengeBtnText}>{tr(tr('قبول التحدي ومواجهة الفريق'))}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Share Challenge Link when open */}
                {status === 'open' && isHost && (
                  <View style={styles.shareBannerBox}>
                    <TouchableOpacity
                      style={styles.whatsAppShareBtn}
                      onPress={() => void handleShareChallenge()}
                      activeOpacity={0.88}
                    >
                      <MessageCircle size={18} color="#FFFFFF" />
                      <Text style={styles.whatsAppShareBtnText}>
                        {tr('مشاركة رابط التحدي عبر WhatsApp')}
                      </Text>
                      <Share2 size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* Smart Invitation Center: call players from the city to this match */}
                {status === 'open' && isHost && match ? (
                  <View style={styles.inviteRow}>
                    <Button
                      title={tr('دعوة لاعبين')}
                      onPress={() => router.push({ pathname: '/(manager)/invitations/new', params: { matchId: String(match.id) } } as never)}
                      style={styles.inviteBtn}
                    />
                    <Button
                      title={tr('متابعة الدعوات')}
                      variant="outline"
                      onPress={() => router.push({ pathname: '/(manager)/invitations/match/[id]', params: { id: String(match.id) } } as never)}
                      style={styles.inviteBtn}
                    />
                  </View>
                ) : null}
              </View>

              {/* ─── B. Match Information Section ─── */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionBanner}>
                  <Text style={styles.sectionBannerTitle}>{tr(tr('معلومات المباراة'))}</Text>
                  <Info size={20} color="#101418" />
                </View>

                <View style={styles.infoGrid}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLabelWrap}>
                      <MapPin size={18} color="#101418" />
                      <Text style={styles.infoLabelText}>{tr(tr('الملعب'))}</Text>
                    </View>
                    <Text style={styles.infoValueText}>
                      {[venue, city].filter(Boolean).join(' • ')}
                    </Text>
                  </View>

                  <View style={styles.infoDivider} />

                  <View style={styles.infoRow}>
                    <View style={styles.infoLabelWrap}>
                      <Calendar size={18} color="#101418" />
                      <Text style={styles.infoLabelText}>{tr(tr('التاريخ'))}</Text>
                    </View>
                    <Text style={styles.infoValueText}>{formattedDate}</Text>
                  </View>

                  <View style={styles.infoDivider} />

                  <View style={styles.infoRow}>
                    <View style={styles.infoLabelWrap}>
                      <Clock size={18} color="#101418" />
                      <Text style={styles.infoLabelText}>{tr(tr('التوقيت'))}</Text>
                    </View>
                    <Text style={styles.infoValueText}>{formattedTime}</Text>
                  </View>

                  {match.notes ? (
                    <>
                      <View style={styles.infoDivider} />
                      <View style={styles.notesBox}>
                        <Text style={styles.notesLabel}>{tr(tr('ملاحظات المنظم:'))}</Text>
                        <Text style={styles.notesText}>{match.notes}</Text>
                      </View>
                    </>
                  ) : null}
                </View>
              </View>

              {/* ─── C. Challenge Proposals (For Host of Open Match) ─── */}
              {isHost && status === 'open' && pendingProposals.length > 0 && (
                <View style={styles.sectionCard}>
                  <View style={[styles.sectionBanner, { backgroundColor: '#EA580C' }]}>
                    <Text style={styles.sectionBannerTitle}>
                      {tr('طلبات الفرق لمواجهتك ({0})', [pendingProposals.length])}
                    </Text>
                    <Flame size={20} color="#FFFFFF" />
                  </View>

                  <View style={styles.sectionBody}>
                    {pendingProposals.map((prop) => {
                      const teamTitle =
                        prop.type === 'registered'
                          ? prop.team?.name ?? tr('فريق مسجل')
                          : tr('{0} (ضيف)', [prop.guest_team_name ?? 'فريق ضيف']);
                      const contactPhone =
                        prop.type === 'registered'
                          ? prop.team?.manager?.phone
                          : prop.guest_phone;
                      return (
                        <View key={prop.id} style={styles.proposalItemCard}>
                          <View style={styles.proposalHeaderRow}>
                            <Text style={styles.proposalTeamName}>{teamTitle}</Text>
                            {contactPhone ? (
                              <View style={styles.phoneBadge}>
                                <Phone size={12} color="#101418" />
                                <Text style={styles.phoneBadgeText}>{contactPhone}</Text>
                              </View>
                            ) : null}
                          </View>
                          {prop.notes ? (
                            <Text style={styles.proposalNotesText}>{prop.notes}</Text>
                          ) : null}
                          <TouchableOpacity
                            style={styles.confirmProposalBtn}
                            onPress={() => void handleConfirmProposal(prop.id)}
                            disabled={confirmProposalMutation.isPending}
                          >
                            <Check size={16} color="#FFFFFF" />
                            <Text style={styles.confirmProposalBtnText}>
                              {tr('اعتماد هذا الفريق كمنافس')}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* ─── D. Match Controls & Score Management ─── */}
              {(canStart || isLiveOrFinished || status === 'open' || status === 'accepted') && (
                <View style={styles.sectionCard}>
                  <View style={styles.sectionBanner}>
                    <Text style={styles.sectionBannerTitle}>{tr(tr('إدارة حالة المباراة والنتيجة'))}</Text>
                    <Trophy size={20} color="#101418" />
                  </View>

                  <View style={styles.sectionBody}>
                    {canStart && (
                      <TouchableOpacity
                        style={styles.startMatchBtn}
                        onPress={() => setStartOpen(true)}
                        activeOpacity={0.88}
                      >
                        <Trophy size={20} color="#FFFFFF" />
                        <Text style={styles.startMatchBtnText}>{tr(tr('بدء المباراة الآن (مباشر)'))}</Text>
                      </TouchableOpacity>
                    )}

                    {(isLiveOrFinished || status === 'accepted') && (
                      <View style={styles.scoreActionsCol}>
                        {scoreStatus === 'pending_confirmation' ? (
                          <View style={styles.pendingConfirmBox}>
                            <Text style={styles.pendingConfirmText}>
                              {tr('النتيجة المسجلة ({0} - {1}) بانتظار التأكيد النهائي.', [match.host_score ?? 0, match.opponent_score ?? 0])}
                            </Text>
                            <View style={styles.confirmDisputeRow}>
                              <TouchableOpacity
                                style={styles.disputeBtn}
                                onPress={() => setDisputeScoreOpen(true)}
                                disabled={isFinished}
                              >
                                <X size={16} color="#DC2626" />
                                <Text style={styles.disputeBtnText}>{tr(tr('اعتراض'))}</Text>
                              </TouchableOpacity>

                              <TouchableOpacity
                                style={styles.confirmScoreBtn}
                                onPress={() => setConfirmScoreOpen(true)}
                              >
                                <Check size={16} color="#101418" />
                                <Text style={styles.confirmScoreBtnText}>{tr(tr('تأكيد النتيجة'))}</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : !isFinished ? (
                          <TouchableOpacity
                            style={styles.submitScoreBtn}
                            onPress={() => {
                              resetScores();
                              setScoreModalOpen(true);
                            }}
                            activeOpacity={0.88}
                          >
                            <Swords size={18} color="#FFFFFF" />
                            <Text style={styles.submitScoreBtnText}>{tr(tr('تسجيل / تحديث نتيجة المباراة'))}</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    )}

                    {/* Cancel Match Option for Open or Accepted */}
                    {(status === 'open' || status === 'accepted') && (
                      <TouchableOpacity
                        style={styles.cancelMatchBtn}
                        onPress={() => setCancelModalOpen(true)}
                        activeOpacity={0.85}
                      >
                        <Trash2 size={16} color="#DC2626" />
                        <Text style={styles.cancelMatchBtnText}>
                          {status === 'open' ? tr('حذف / إلغاء طلب المباراة') : tr('إلغاء المباراة المؤكدة')}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              {/* ─── E. Player Applicants & Roster ─── */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionBanner}>
                  <Text style={styles.sectionBannerTitle}>
                    {tr('طلبات انضمام اللاعبين ({0})', [pendingApplicants.length])}
                  </Text>
                  <Users size={20} color="#101418" />
                </View>

                <View style={styles.sectionBody}>
                  {pendingApplicants.length === 0 ? (
                    <Text style={styles.emptySectionText}>
                      {tr('لا توجد طلبات انضمام معلقة من لاعبين حالياً.')}
                    </Text>
                  ) : (
                    pendingApplicants.map((app) => (
                      <View key={app.id} style={styles.applicantItem}>
                        <View style={styles.applicantActions}>
                          <TouchableOpacity
                            style={styles.appDeclineBtn}
                            onPress={() => handleRespondApplicant(app.id, 'decline')}
                            disabled={respondAppMutation.isPending}
                          >
                            <X size={16} color="#DC2626" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.appAcceptBtn}
                            onPress={() => handleRespondApplicant(app.id, 'accept')}
                            disabled={respondAppMutation.isPending}
                          >
                            <Check size={16} color="#FFFFFF" />
                            <Text style={styles.appAcceptBtnText}>{tr(tr('قبول'))}</Text>
                          </TouchableOpacity>
                        </View>

                        <View style={styles.applicantInfo}>
                          <Text style={styles.applicantName}>
                            {app.player?.name ?? tr('لاعب متقدم')}
                          </Text>
                          {app.position ? (
                            <Text style={styles.applicantPosition}>{tr('المركز: {0}', [app.position])}</Text>
                          ) : null}
                        </View>
                      </View>
                    ))
                  )}

                  {joinedPlayers.length > 0 && (
                    <View style={styles.joinedRosterBox}>
                      <Text style={styles.joinedRosterTitle}>
                        {tr('اللاعبون المقبولون في المباراة ({0}):', [joinedPlayers.length])}
                      </Text>
                      {joinedPlayers.map((p) => (
                        <View key={p.id} style={styles.joinedPlayerRow}>
                          <Text style={styles.joinedPlayerPos}>{p.position || tr('لاعب')}</Text>
                          <View style={styles.joinedPlayerRight}>
                            <Text style={styles.joinedPlayerName}>
                              {p.player?.name ?? tr('لاعب')}
                            </Text>
                            <UserCheck size={16} color="#101418" />
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            </>
          )}
        </ScrollView>


        {/* ─── Score Input Modal ─── */}
        <RNModal
          visible={scoreModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setScoreModalOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setScoreModalOpen(false)}>
            <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setScoreModalOpen(false)}>
                  <X size={22} color="#64748B" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>{tr(tr('تسجيل نتيجة المباراة'))}</Text>
              </View>

              <View style={styles.scoreInputsRow}>
                <View style={styles.scoreInputCol}>
                  <Text style={styles.scoreTeamLabel} numberOfLines={1}>
                    {hostName}
                  </Text>
                  <TextInput
                    style={styles.scoreNumberInput}
                    keyboardType="number-pad"
                    maxLength={2}
                    value={hostScoreInput}
                    onChangeText={setHostScoreInput}
                    textAlign="center"
                  />
                </View>

                <Text style={styles.scoreDash}>:</Text>

                <View style={styles.scoreInputCol}>
                  <Text style={styles.scoreTeamLabel} numberOfLines={1}>
                    {awayName}
                  </Text>
                  <TextInput
                    style={styles.scoreNumberInput}
                    keyboardType="number-pad"
                    maxLength={2}
                    value={oppScoreInput}
                    onChangeText={setOppScoreInput}
                    textAlign="center"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleSubmitScore}
                disabled={submitScoreMutation.isPending}
              >
                <Text style={styles.modalPrimaryBtnText}>{tr(tr('حفظ وإرسال النتيجة'))}</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </RNModal>

        {/* ─── Cancel Match Modal ─── */}
        <RNModal
          visible={cancelModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setCancelModalOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setCancelModalOpen(false)}>
            <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setCancelModalOpen(false)}>
                  <X size={22} color="#64748B" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>{tr(tr('تأكيد إلغاء المباراة'))}</Text>
              </View>

              {status !== 'open' && (
                <>
                  <Text style={styles.cancelPromptText}>{tr(tr('يرجى تحديد سبب الإلغاء لإشعار الفريق الآخر:'))}</Text>
                  <TextInput
                    style={styles.cancelReasonInput}
                    value={cancelReason}
                    onChangeText={setCancelReason}
                    placeholder={tr('سبب الإلغاء...')}
                    textAlign="right"
                  />
                </>
              )}

              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: '#DC2626', marginTop: 12 }]}
                onPress={() => void handleCancelOrDeleteMatch()}
                disabled={deleteOpenMutation.isPending || cancelMatchMutation.isPending}
              >
                <Text style={styles.modalPrimaryBtnText}>{tr(tr('تأكيد الإلغاء'))}</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </RNModal>

        <ConfirmationDialog
          visible={startOpen}
          title={tr('بدء المباراة؟')}
          description={tr('سيتم تحويل حالة المباراة إلى مباشرة الآن.')}
          confirmLabel={tr('بدء المباراة')}
          cancelLabel={tr('تراجع')}
          loading={startMutation.isPending}
          onConfirm={handleStart}
          onCancel={() => setStartOpen(false)}
        />

        <ConfirmationDialog
          visible={confirmScoreOpen}
          title={tr('تأكيد النتيجة النهائية؟')}
          description={tr('تأكيدك يعتمد نتيجة المباراة رسمياً في ترتيب الفرق.')}
          confirmLabel={tr('تأكيد النتيجة')}
          cancelLabel={tr('تراجع')}
          loading={confirmScoreMutation.isPending}
          onConfirm={handleConfirmScore}
          onCancel={() => setConfirmScoreOpen(false)}
        />

        <ConfirmationDialog
          visible={disputeScoreOpen}
          title={tr('الاعتراض على النتيجة؟')}
          description={tr('سيتم إرجاع النتيجة للمراجعة وإشعار الفريق المنظم.')}
          destructive
          confirmLabel={tr('تسجيل اعتراض')}
          cancelLabel={tr('تراجع')}
          loading={disputeScoreMutation.isPending}
          onConfirm={handleDisputeScore}
          onCancel={() => setDisputeScoreOpen(false)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inviteRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  inviteBtn: { flex: 1 },
  screenBg: {
    backgroundColor: '#F2F4F5',
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  heroTopStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
  },
  formatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  formatPillText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#101418',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '900',
  },
  vsMatchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  teamLogo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: '#A8FF24',
  },
  teamShield: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamNameText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#101418',
    textAlign: 'center',
  },
  teamRoleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  vsCenterCol: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
    gap: 6,
  },
  vsCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EAF7FF',
    borderWidth: 2,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsCircleText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0284C7',
  },
  scoreBoardBox: {
    backgroundColor: '#101418',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  scoreBoardText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pendingScorePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pendingScorePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  heroActionsWrap: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  directRespondRow: {
    flexDirection: 'row',
    gap: 10,
  },
  declineChallengeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 14,
  },
  declineChallengeBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#DC2626',
  },
  acceptChallengeBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#101418',
    paddingVertical: 12,
    borderRadius: 14,
  },
  acceptChallengeBtnFull: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#101418',
    paddingVertical: 14,
    borderRadius: 16,
  },
  acceptChallengeBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  shareBannerBox: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  whatsAppShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    paddingVertical: 12,
    borderRadius: 14,
  },
  whatsAppShareBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  sectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  sectionBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#101418',
  },
  sectionBody: {
    padding: 16,
    gap: 12,
  },
  infoGrid: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabelText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#64748B',
  },
  infoValueText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#101418',
    flex: 1,
    textAlign: 'left',
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  notesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    alignItems: 'flex-end',
  },
  notesLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: '#101418',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'right',
  },
  proposalItemCard: {
    backgroundColor: '#FFF7ED',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#FDBA74',
    gap: 8,
  },
  proposalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  proposalTeamName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#101418',
  },
  phoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  phoneBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#101418',
  },
  proposalNotesText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textAlign: 'right',
  },
  confirmProposalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#101418',
    paddingVertical: 10,
    borderRadius: 12,
  },
  confirmProposalBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  startMatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#101418',
    paddingVertical: 14,
    borderRadius: 16,
  },
  startMatchBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreActionsCol: {
    gap: 10,
  },
  pendingConfirmBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 10,
  },
  pendingConfirmText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
    textAlign: 'right',
  },
  confirmDisputeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  disputeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    paddingVertical: 11,
    borderRadius: 12,
  },
  disputeBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#DC2626',
  },
  confirmScoreBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#A8FF24',
    paddingVertical: 11,
    borderRadius: 12,
  },
  confirmScoreBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#101418',
  },
  submitScoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 13,
    borderRadius: 14,
  },
  submitScoreBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  cancelMatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelMatchBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#DC2626',
  },
  emptySectionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 8,
  },
  applicantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  applicantInfo: {
    alignItems: 'flex-end',
  },
  applicantName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#101418',
  },
  applicantPosition: {
    fontSize: 12,
    fontWeight: '700',
    color: '#101418',
    marginTop: 2,
  },
  applicantActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appDeclineBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appAcceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#101418',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  appAcceptBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  joinedRosterBox: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  joinedRosterTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#101418',
    textAlign: 'right',
  },
  joinedPlayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#E9FBF2',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  joinedPlayerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  joinedPlayerName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#101418',
  },
  joinedPlayerPos: {
    fontSize: 12,
    fontWeight: '800',
    color: '#101418',
  },
  stateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    gap: 10,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#101418',
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#A8FF24',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
    marginTop: 6,
  },
  retryBtnText: {
    color: '#101418',
    fontSize: 14,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 47, 54, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 2,
    borderColor: '#A8FF24',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#101418',
  },
  scoreInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginVertical: 16,
  },
  scoreInputCol: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  scoreTeamLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#101418',
  },
  scoreNumberInput: {
    width: 76,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#A8FF24',
    fontSize: 26,
    fontWeight: '900',
    color: '#101418',
  },
  scoreDash: {
    fontSize: 28,
    fontWeight: '900',
    color: '#64748B',
    marginHorizontal: 8,
  },
  modalPrimaryBtn: {
    backgroundColor: '#101418',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  cancelPromptText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    textAlign: 'right',
    marginBottom: 8,
  },
  cancelReasonInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    padding: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#101418',
  },
});
