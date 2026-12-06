import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { matchApi, type SquadPlayer } from '@/api/committeeMatch';
import { updateSquadPlayer } from '@/api/committeeSquad';
import { Camera, X } from '@/components/icons';
import { ChoiceChips } from '@/components/tournament/ChoiceChips';
import { useRun } from '@/components/tournament/useRun';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { compressSquareImage, resolveImageUrl } from '@/utils/image';
import { isNumber, POSITIONS } from '@/utils/squad';
import { asciiDigits } from '@/utils/tournamentForm';

function Form({ id, teamId, player, onClose }: { id: string; teamId: string; player: SquadPlayer; onClose: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const { colors } = useTheme();
  const toast = useToast();
  const { run, busy } = useRun();
  const [name, setName] = useState(player.name);
  const [number, setNumber] = useState(player.number != null ? String(player.number) : '');
  const [position, setPosition] = useState<string | null>(player.position ?? null);
  const [photo, setPhoto] = useState<string | null>(null);
  const digits = asciiDigits(number.trim());
  const shown = photo ?? resolveImageUrl(player.photo_thumbnail_url ?? player.photo_url);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return toast.show(t('committee.team.noPhotos'), 'error');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85, exif: false });
    const uri = result.canceled ? null : result.assets?.[0]?.uri;
    if (!uri) return;
    try {
      setPhoto((await compressSquareImage(uri, 512, 500)).uri);
    } catch {
      toast.show(t('committee.team.badPhoto'), 'error');
    }
  };

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.charcoal }]}>
        <AppText variant="h3" color={colors.textOnDark} numberOfLines={1} style={styles.flex} accessibilityRole="header">
          {player.name}
        </AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close', 'إغلاق')} onPress={onClose} style={styles.close}>
          <X size={24} color={colors.textOnDark} />
        </Pressable>
      </View>
      <ScrollView style={styles.shrink} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel={t('committee.player.photo')} onPress={() => void pick()} style={styles.photoArea}>
          <View style={[styles.photo, { backgroundColor: colors.bgMuted }]}>
            {shown ? <Image source={{ uri: shown }} style={styles.image} /> : <Camera size={32} color={colors.textMuted} />}
          </View>
          <AppText variant="captionBold">{t('committee.player.photo')}</AppText>
        </Pressable>
        <Input label={t('committee.player.name')} value={name} onChangeText={setName} maxLength={120} />
        <Input
          label={t('committee.player.number')}
          value={number}
          onChangeText={setNumber}
          maxLength={2}
          keyboardType="numeric"
          error={isNumber(digits) ? undefined : t('committee.player.problem.number')}
        />
        <ChoiceChips<string | null>
          options={POSITIONS.map((value) => ({ value, label: t(`committee.position.${value}`) }))}
          value={position}
          onChange={setPosition}
        />
        <Button
          title={t(player.in_squad ? 'committee.squad.remove' : 'committee.squad.include')}
          variant="ghost"
          disabled={busy}
          onPress={() => run(() => matchApi.togglePlayer(id, teamId, player.id), onClose)}
        />
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Button
          title={t('committee.team.save')}
          disabled={!name.trim() || !isNumber(digits)}
          loading={busy}
          onPress={() =>
            run(
              () =>
                updateSquadPlayer(id, teamId, player.id, {
                  name: name.trim(),
                  number: digits === '' ? null : Number(digits),
                  position,
                  photoUri: photo,
                }),
              onClose,
            )
          }
          fullWidth
        />
      </View>
    </>
  );
}

export function PlayerSheet({ player, ...props }: { id: string; teamId: string; player: SquadPlayer | null; onClose: () => void }): React.JSX.Element {
  return (
    <Modal visible={!!player} onClose={props.onClose} bottom>
      {player ? <Form key={player.id} player={player} {...props} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shrink: { flexShrink: 1 },
  fields: { gap: spacing.md, padding: spacing.md },
  photoArea: { alignItems: 'center', gap: spacing.xs },
  photo: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
