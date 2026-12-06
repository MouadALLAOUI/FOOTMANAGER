import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  useChangePosition,
  useRemoveMember,
  useSquadMemberDetail,
  useUpdatePlayer,
} from '@/api/managerTeam';
import { Shirt, Trash2, User, Users } from '@/components/icons';
import { AjiNqssroTabBar } from '@/components/navigation/AjiNqssroTabBar';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: 'حارس مرمى',
  defender: 'مدافع',
  midfielder: 'وسط',
  forward: 'مهاجم',
};

const FOOT_LABELS: Record<string, string> = { right: 'اليمنى', left: 'اليسرى', both: 'كلتاهما' };

export default function SquadMemberDetailScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const { player: squadMember, isLoading, isError, error, refetch } = useSquadMemberDetail(params.id);

  const changePositionMutation = useChangePosition();
  const updatePlayerMutation = useUpdatePlayer();
  const removeMemberMutation = useRemoveMember();

  const [positionModalVisible, setPositionModalVisible] = useState(false);
  const [jerseyModalVisible, setJerseyModalVisible] = useState(false);
  const [newJerseyInput, setNewJerseyInput] = useState('');

  // ── Handlers ──
  const handleSelectPosition = async (posKey: string) => {
    setPositionModalVisible(false);
    if (!squadMember?.id) return;
    try {
      await changePositionMutation.mutateAsync({
        id: squadMember.id,
        position: posKey,
      });
      Alert.alert(tr('تم بنجاح'), tr('تم تحديث مركز اللاعب داخل الفريق.'));
    } catch {
      Alert.alert(tr('تنبيه'), tr('تعذر تحديث المركز، يرجى المحاولة مرة أخرى.'));
    }
  };

  const handleSaveJerseyNumber = async () => {
    const num = parseInt(newJerseyInput, 10);
    if (isNaN(num) || num < 0 || num > 99) {
      Alert.alert(tr('خطأ'), tr('يرجى إدخال رقم قميص صالح بين 0 و 99.'));
      return;
    }
    setJerseyModalVisible(false);
    if (!squadMember?.id) return;
    try {
      await updatePlayerMutation.mutateAsync({
        id: squadMember.id,
        data: { number: num },
      });
      Alert.alert(tr('تم بنجاح'), tr('تم تعيين رقم القميص ({0}) للاعب.', [num]));
    } catch {
      Alert.alert(tr('تنبيه'), tr('تعذر تحديث رقم القميص، يرجى المحاولة مرة أخرى.'));
    }
  };

  const handleConfirmRemove = () => {
    Alert.alert(
      tr('إزالة من الفريق'),
      tr('هل أنت متأكد من رغبتك في إزالة اللاعب "{0}" من قائمة الفريق؟', [squadMember?.name]),
      [
        { text: tr('إلغاء'), style: 'cancel' },
        {
          text: tr('إزالة'),
          style: 'destructive',
          onPress: async () => {
            if (!squadMember?.id) return;
            try {
              await removeMemberMutation.mutateAsync(squadMember.id);
              Alert.alert(tr('تمت الإزالة'), tr('تم حذف اللاعب من الفريق بنجاح.'), [
                { text: tr('حسناً'), onPress: () => router.back() },
              ]);
            } catch {
              Alert.alert(tr('خطأ'), tr('تعذر حذف اللاعب من الفريق.'));
            }
          },
        },
      ]
    );
  };

  if (!squadMember) {
    if (isLoading) return <Loading />;
    if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
    return <EmptyState icon={<User size={40} color={colors.textSubtle} />} title={tr('اللاعب غير موجود في فريقك')} />;
  }

  const rawPos = squadMember.position || squadMember.preferred_position || '';
  // Only what the API returned; a missing field is not shown.
  const facts = [
    [tr('المركز'), POSITION_LABELS[rawPos]],
    [tr('رقم القميص'), squadMember.number != null ? String(squadMember.number) : null],
    [tr('تاريخ الانضمام'), squadMember.joined_at?.slice(0, 10)],
    [tr('القدم المفضلة'), squadMember.preferred_foot && (FOOT_LABELS[squadMember.preferred_foot] ?? squadMember.preferred_foot)],
    [tr('الطول'), squadMember.height_cm ? tr('{0} سم', [squadMember.height_cm]) : null],
    [tr('الوزن'), squadMember.weight_kg ? tr('{0} كغ', [squadMember.weight_kg]) : null],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <Avatar uri={squadMember.avatar_url} name={squadMember.name} size="xl" />
          <Text style={[styles.name, { color: colors.text }]}>{squadMember.name}</Text>
        </Card>

        {facts.length > 0 ? (
          <Card>
            {facts.map(([label, value], index) => (
              <View
                key={label}
                style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              >
                <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
                <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Button
          title={tr('تعديل المركز')}
          variant="secondary"
          fullWidth
          leftIcon={<Users size={18} color={colors.textOnDark} />}
          onPress={() => setPositionModalVisible(true)}
        />
        <Button
          title={tr('تغيير رقم القميص')}
          variant="outline"
          fullWidth
          leftIcon={<Shirt size={18} color={colors.text} />}
          onPress={() => {
            setNewJerseyInput(String(squadMember.number ?? ''));
            setJerseyModalVisible(true);
          }}
        />
        <Button
          title={tr('إزالة من الفريق')}
          variant="ghost"
          fullWidth
          leftIcon={<Trash2 size={18} color={colors.danger} />}
          onPress={handleConfirmRemove}
        />
      </ScrollView>

      <AjiNqssroTabBar mode="manager" activeTab="team" />

      <Modal visible={positionModalVisible} onClose={() => setPositionModalVisible(false)} title={tr('تعديل مركز اللاعب')}>
        <View style={styles.modalList}>
          {Object.entries(POSITION_LABELS).map(([key, label]) => (
            <Button
              key={key}
              title={label}
              variant={rawPos === key ? 'primary' : 'outline'}
              fullWidth
              onPress={() => void handleSelectPosition(key)}
            />
          ))}
        </View>
      </Modal>

      <Modal visible={jerseyModalVisible} onClose={() => setJerseyModalVisible(false)} title={tr('تغيير رقم القميص')}>
        <View style={styles.modalList}>
          <Input
            label={tr('رقم القميص (من 0 إلى 99)')}
            value={newJerseyInput}
            onChangeText={setNewJerseyInput}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Button title={tr('حفظ')} fullWidth onPress={() => void handleSaveJerseyNumber()} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: { alignItems: 'center', gap: spacing.sm },
  name: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm },
  label: { fontSize: 14 },
  value: { fontSize: 14, fontWeight: '700' },
  modalList: { gap: spacing.sm },
});
