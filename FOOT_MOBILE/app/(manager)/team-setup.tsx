import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImagePlus } from '@/components/icons';

import { post, upload } from '@/api/client';
import { getUserMessage } from '@/api/errors';
import { useOnboardingStatus, type OnboardingStatus } from '@/api/onboarding';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { CitySelect } from '@/components/registration/CitySelect';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';

const CATEGORIES = ['adult', 'teenager', 'children'];
// 0 is Sunday, as the server counts days; listed from Monday.
const DAYS = [1, 2, 3, 4, 5, 6, 0];
const HOURS = [15, 16, 17, 18, 19, 20];

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}
    >
      <Text style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const toggle = (list: number[], value: number): number[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function TeamSetupScreen(): React.JSX.Element {
  const { data, isLoading, isError, refetch } = useOnboardingStatus();
  const { t } = useI18n();

  if (isLoading) return <ActivityIndicator style={styles.loading} />;
  if (isError || !data) {
    return (
      <AuthShell title={t('setup.title')} subtitle={t('setup.loadFailed')}>
        <Button title={t('setup.retry')} onPress={() => void refetch()} fullWidth />
      </AuthShell>
    );
  }
  // The form starts from what the server already holds, so it mounts only once that has arrived.
  return <TeamSetupForm status={data} />;
}

function TeamSetupForm({ status }: { status: OnboardingStatus }): React.JSX.Element {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, locale } = useI18n();
  const { colors } = useTheme();

  const [name, setName] = useState(status.team?.name ?? '');
  const [city, setCity] = useState(status.team?.city ?? '');
  const [category, setCategory] = useState(status.team?.category ?? 'adult');
  const [presetId, setPresetId] = useState<number | null>(null);
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [days, setDays] = useState<number[]>([]);
  const [hours, setHours] = useState<number[]>([]);
  const [stadiumId, setStadiumId] = useState<number | null>(null);
  const [pitchName, setPitchName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [warnings, setWarnings] = useState<string[] | null>(null);

  const stadium = status.stadiums?.find((s) => s.id === stadiumId);
  const goHome = () => router.replace('/(manager)' as never);

  const pickLogo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (result.canceled) return;
    setLogoUri(result.assets[0].uri);
    setPresetId(null);
  };

  const save = async () => {
    setError('');
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = t('setup.required');
    if (!city) found.city = t('setup.required');
    // The weekly time is optional, but half of one would be dropped silently.
    if (days.length > 0 !== hours.length > 0) found.schedule = t('setup.scheduleIncomplete');
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const team = { name: name.trim(), city, category };
      if (logoUri) {
        const form = new FormData();
        Object.entries(team).forEach(([key, value]) => form.append(key, value));
        form.append('logo', { uri: logoUri, name: 'team_logo.jpg', type: 'image/jpeg' } as never);
        await upload('/manager/onboarding/team', form);
      } else {
        await post('/manager/onboarding/team', { ...team, ...(presetId ? { preset_id: presetId } : {}) });
      }

      let skipped: string[] = [];
      if (days.length > 0) {
        const res = await post<{ warnings?: string[] }>('/manager/onboarding/schedule', {
          has_regular_time: true,
          schedules: days.flatMap((day) =>
            hours.map((hour) => ({
              day_of_week: day,
              start_time: `${hour}:00`,
              end_time: `${hour + 1}:00`,
              pitch_name: stadium?.name ?? pitchName.trim(),
              terrain_id: stadiumId,
              reservation_type: 'weekly_subscription',
            })),
          ),
        });
        // The server skips clashing times and says so here.
        skipped = res.warnings ?? [];
      }

      await post('/manager/onboarding/complete', {});
      await queryClient.invalidateQueries();
      setWarnings(skipped);
    } catch (e: unknown) {
      setError(getUserMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (warnings) {
    return (
      <AuthShell icon={Check} title={t('setup.savedTitle')} subtitle={stadiumId && days.length ? t('setup.requestSent') : undefined}>
        {warnings.map((warning) => (
          <Text key={warning} style={[styles.note, { color: colors.danger }]}>{warning}</Text>
        ))}
        <Button title={t('setup.goHome')} onPress={goHome} fullWidth />
      </AuthShell>
    );
  }

  // 2024-01-07 was a Sunday, so adding the day number gives that weekday's name.
  // Not formatDate: it always adds the day and year.
  const dayName = (day: number) =>
    new Date(2024, 0, 7 + day).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale, { weekday: 'long' });

  return (
    <AuthShell title={t('setup.title')} subtitle={t('setup.desc')} error={error}>
      <Input label={t('setup.name')} value={name} onChangeText={setName} error={errors.name} />
      <CitySelect label={t('setup.city')} value={city || null} onChange={(v) => setCity(v ?? '')} error={errors.city} />

      <Text style={[styles.heading, { color: colors.text }]}>{t('setup.category')}</Text>
      <View style={styles.wrap}>
        {CATEGORIES.map((value) => (
          <Chip key={value} label={t(`setup.category_${value}`)} selected={category === value} onPress={() => setCategory(value)} />
        ))}
      </View>

      <Text style={[styles.heading, { color: colors.text }]}>{t('setup.logo')}</Text>
      <View style={styles.wrap}>
        {(status.presets ?? []).map((preset) => {
          const uri = resolveImageUrl(preset.image_url);
          return uri ? (
            <Pressable
              key={preset.id}
              onPress={() => {
                setPresetId(preset.id);
                setLogoUri(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={preset.name}
              accessibilityState={{ selected: presetId === preset.id }}
              style={[styles.logo, { borderColor: presetId === preset.id ? colors.text : colors.border }]}
            >
              <Image source={{ uri }} style={styles.logoImage} resizeMode="contain" />
            </Pressable>
          ) : null;
        })}
        <Pressable
          onPress={() => void pickLogo()}
          accessibilityRole="button"
          accessibilityLabel={t('setup.ownLogo')}
          style={[styles.logo, { borderColor: logoUri ? colors.text : colors.border }]}
        >
          {logoUri ? <Image source={{ uri: logoUri }} style={styles.logoImage} /> : <ImagePlus size={24} color={colors.textMuted} />}
        </Pressable>
      </View>

      <Text style={[styles.heading, { color: colors.text }]}>{t('setup.schedule')}</Text>
      <View style={styles.wrap}>
        {DAYS.map((day) => (
          <Chip key={day} label={dayName(day)} selected={days.includes(day)} onPress={() => setDays((list) => toggle(list, day))} />
        ))}
      </View>
      <View style={styles.wrap}>
        {HOURS.map((hour) => (
          <Chip key={hour} label={`${hour}:00`} selected={hours.includes(hour)} onPress={() => setHours((list) => toggle(list, hour))} />
        ))}
      </View>
      {errors.schedule ? <Text style={[styles.note, { color: colors.danger }]}>{errors.schedule}</Text> : null}
      <View style={styles.wrap}>
        <Chip label={t('setup.otherPitch')} selected={stadiumId === null} onPress={() => setStadiumId(null)} />
        {(status.stadiums ?? []).map((s) => (
          <Chip key={s.id} label={s.name} selected={stadiumId === s.id} onPress={() => setStadiumId(s.id)} />
        ))}
      </View>
      {stadiumId === null ? (
        <Input label={t('setup.pitchName')} value={pitchName} onChangeText={setPitchName} />
      ) : (
        <Text style={[styles.note, { color: colors.textMuted }]}>{t('setup.requestNote')}</Text>
      )}

      <Button title={t('setup.save')} onPress={() => void save()} loading={saving} fullWidth />
      <TextLink title={t('setup.later')} onPress={goHome} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  heading: { fontSize: 16, fontFamily: fontFamily.bold },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, borderWidth: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 13, fontFamily: fontFamily.bold },
  logo: { width: 72, height: 72, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logoImage: { width: '100%', height: '100%' },
  note: { fontSize: 13, lineHeight: 20, fontFamily: fontFamily.semibold },
});
