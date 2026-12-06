import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { createFreeTeam, updateFreeTeam } from '@/api/committeeFreeTeam';
import { matchApi } from '@/api/committeeMatch';
import { type CommitteeTeamBrief, type CommitteeTournamentTeam, useCommitteeAction } from '@/api/committeeTournaments';
import { getApiErrorMessage } from '@/api/errors';
import { Camera, X } from '@/components/icons';
import { buzz } from '@/components/match/Alive';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { compressSquareImage, resolveImageUrl } from '@/utils/image';
import { parsePlayers } from '@/utils/matchDay';
import { asciiDigits } from '@/utils/tournamentForm';

/** The server takes at most 30 players at a time. */
const BATCH = 30;

function Form({
  tournamentId,
  team,
  phone: savedPhone,
  existing,
  onClose,
}: {
  tournamentId: number;
  /** null when registering a new team */
  team: CommitteeTeamBrief | null;
  phone?: string | null;
  existing: CommitteeTournamentTeam[];
  onClose: () => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const action = useCommitteeAction();
  const [name, setName] = useState(team?.name ?? '');
  const [city, setCity] = useState(team?.city ?? '');
  const [phone, setPhone] = useState(savedPhone ?? '');
  const [logo, setLogo] = useState<string | null>(null);
  const [text, setText] = useState('');

  const players = parsePlayers(asciiDigits(text));
  const tooMany = players.length > BATCH;
  const shown = logo ?? resolveImageUrl(team?.logo_url);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return toast.show(t('committee.team.noPhotos'), 'error');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85, exif: false });
    const uri = result.canceled ? null : result.assets?.[0]?.uri;
    if (!uri) return;
    try {
      setLogo((await compressSquareImage(uri, 512, 500)).uri);
    } catch {
      toast.show(t('committee.team.badPhoto'), 'error');
    }
  };

  /** Register first; a logo or player list that then fails can be added again later. */
  const save = async (): Promise<string[]> => {
    const wanted = name.trim();
    let teamId = team?.id;
    if (teamId == null) {
      const before = new Set(existing.map((row) => row.team?.id));
      const after = await createFreeTeam(tournamentId, wanted, asciiDigits(phone.trim()) || null);
      teamId = after.data.find((row) => !before.has(row.team?.id) && row.team?.name === wanted)?.team?.id;
      if (teamId == null) return [t('committee.team.later')];
    }
    const failed: string[] = [];
    const attempt = async (label: string, call: () => Promise<unknown>) => {
      try {
        await call();
      } catch (error) {
        failed.push(`${label}: ${getApiErrorMessage(error, t('committee.failed'))}`);
      }
    };
    const renamed = team && wanted !== team.name ? wanted : undefined;
    const moved = city.trim() !== (team?.city ?? '') ? city.trim() || null : undefined;
    const number = asciiDigits(phone.trim());
    // a new team already has its phone from registration
    const called = team && number !== (savedPhone ?? '') ? number || null : undefined;
    if (logo || renamed || moved !== undefined || called !== undefined) {
      await attempt(t(logo ? 'committee.team.logo' : 'committee.team.info'), () =>
        updateFreeTeam(tournamentId, teamId, { name: renamed, city: moved, phone: called, logoUri: logo }),
      );
    }
    if (players.length > 0) await attempt(t('committee.team.players'), () => matchApi.addPlayers(String(tournamentId), String(teamId), players));
    return failed;
  };

  const submit = () =>
    action.mutate(save, {
      onSuccess: (result) => {
        const failed = result as string[];
        buzz(true);
        toast.show(failed.length ? `${t('committee.team.partly')} ${failed.join(' - ')}` : t('committee.done'), failed.length ? 'error' : 'success');
        onClose();
      },
      onError: (error) => toast.show(getApiErrorMessage(error, t('committee.failed')), 'error'),
    });

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.charcoal }]}>
        <AppText variant="h3" color={colors.textOnDark} style={styles.flex} accessibilityRole="header">
          {t(team ? 'committee.team.edit' : 'committee.team.new')}
        </AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close', 'إغلاق')} onPress={onClose} style={styles.close}>
          <X size={24} color={colors.textOnDark} />
        </Pressable>
      </View>

      <ScrollView style={styles.shrink} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel={t('committee.team.logo')} onPress={() => void pick()} style={styles.logoArea}>
          <View style={[styles.logo, { backgroundColor: colors.bgMuted, borderColor: shown ? colors.primary : colors.border }]}>
            {shown ? <Image source={{ uri: shown }} style={styles.image} /> : <Camera size={32} color={colors.textMuted} />}
          </View>
          <AppText variant="captionBold">{t(shown ? 'committee.team.changeLogo' : 'committee.team.addLogo')}</AppText>
        </Pressable>

        <Input label={t('committee.teams.name')} value={name} onChangeText={setName} maxLength={60} />
        <Input label={t('committee.team.phone')} value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        <Input label={t('committee.team.city')} value={city} onChangeText={setCity} maxLength={255} />

        <Input
          label={t('committee.team.players')}
          value={text}
          onChangeText={setText}
          hint={t('committee.squad.addHint')}
          error={tooMany ? t('committee.team.tooMany') : undefined}
        />
        {players.length > 0 ? (
          <View style={styles.chips}>
            {players.map((player, index) => (
              <View key={`${player.name}-${index}`} style={[styles.chip, { backgroundColor: colors.bgMuted }]}>
                {player.number != null ? <AppText variant="captionBold">{player.number}</AppText> : null}
                <AppText variant="caption">{player.name}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        <AppText variant="caption" muted align="center">
          {t('committee.team.later')}
        </AppText>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Button
          title={t(team ? 'committee.team.save' : 'committee.team.register')}
          disabled={!name.trim() || tooMany}
          loading={action.isPending}
          onPress={submit}
          fullWidth
        />
      </View>
    </>
  );
}

export function TeamSheet({
  visible,
  ...props
}: {
  visible: boolean;
  tournamentId: number;
  team: CommitteeTeamBrief | null;
  phone?: string | null;
  existing: CommitteeTournamentTeam[];
  onClose: () => void;
}): React.JSX.Element {
  return (
    <Modal visible={visible} onClose={props.onClose} bottom>
      {visible ? <Form key={props.team?.id ?? 'new'} {...props} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shrink: { flexShrink: 1 },
  fields: { gap: spacing.md, padding: spacing.md },
  logoArea: { alignItems: 'center', gap: spacing.xs },
  logo: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { flexDirection: 'row', gap: spacing.xs, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
