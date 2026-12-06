import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImagePlus, X } from '@/components/icons';

import { post } from '@/api/client';
import { getUserMessage } from '@/api/errors';
import { useAuth } from '@/auth/AuthProvider';
import { AuthShell, TextLink } from '@/components/auth/AuthShell';
import { CitySelect } from '@/components/registration/CitySelect';
import { ManualBookings, type ManualBooking } from '@/components/terrain/ManualBookings';
import { Button } from '@/components/ui/Button';
import { CairoText as Text } from '@/components/ui/CairoText';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

// (terrain)/_layout re-sends whatever is left under these keys once the owner is approved.
const STADIUM_KEY = 'owner.pendingStadium';
const BOOKINGS_KEY = 'owner.manualBookings';
const MAX_PHOTOS = 6;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

interface SavedStadium {
  name?: string;
  city?: string;
  address?: string;
  pricePerHour?: string;
  openTime?: string;
  closeTime?: string;
  photos?: string[];
}

export default function StadiumSetupScreen(): React.JSX.Element {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [saved] = useState(() => persistentStorage.getJson<SavedStadium>(STADIUM_KEY) ?? {});
  const [owner] = useState(() => persistentStorage.getJson<{ phone?: string }>('owner.pendingUser'));
  const phone = user?.phone ?? owner?.phone;

  const [name, setName] = useState(saved.name ?? '');
  const [city, setCity] = useState(saved.city ?? '');
  const [address, setAddress] = useState(saved.address ?? '');
  const [price, setPrice] = useState(saved.pricePerHour ?? '');
  const [openTime, setOpenTime] = useState(saved.openTime ?? '08:00');
  const [closeTime, setCloseTime] = useState(saved.closeTime ?? '23:00');
  const [photos, setPhotos] = useState<string[]>(saved.photos ?? []);
  const [bookings, setBookings] = useState<ManualBooking[]>(() => persistentStorage.getJson<ManualBooking[]>(BOOKINGS_KEY) ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const leave = () => router.replace((user ? '/(terrain)' : '/(auth)') as never);

  const pickPhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError(t('terrain.photoPermission'));
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS,
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return;
    const added = result.assets.map((a) => (a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri));
    setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
  };

  const submit = async () => {
    setError('');
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = t('terrain.required');
    if (!city) found.city = t('terrain.required');
    if (!(Number(price) > 0)) found.price = t('terrain.priceInvalid');
    if (!TIME.test(openTime)) found.openTime = t('terrain.timeInvalid');
    if (!TIME.test(closeTime)) found.closeTime = t('terrain.timeInvalid');
    setErrors(found);
    if (Object.keys(found).length) return;

    persistentStorage.setJson(STADIUM_KEY, {
      name: name.trim(), city, address: address.trim(), pricePerHour: price, openTime, closeTime, photos,
    });
    persistentStorage.setJson(BOOKINGS_KEY, bookings);

    setLoading(true);
    try {
      await post('/register-terrain-details', {
        phone,
        user_id: user?.id,
        name: name.trim(),
        city,
        address: address.trim(),
        price_per_hour: Number(price),
        open_time: openTime,
        close_time: closeTime,
        images: photos,
        bookings,
      });
      persistentStorage.remove(STADIUM_KEY);
      persistentStorage.remove(BOOKINGS_KEY);
      setDone(true);
    } catch (e: unknown) {
      setError(`${getUserMessage(e)} ${t('terrain.keptOnPhone')}`);
    } finally {
      setLoading(false);
    }
  };

  // The details are attached to an owner account, so there must be one.
  if (!phone) {
    return (
      <AuthShell title={t('terrain.setupTitle')} subtitle={t('terrain.needAccount')}>
        <Button title={t('auth.toSignIn')} onPress={() => router.replace('/(auth)')} fullWidth />
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell icon={Check} title={t('terrain.savedTitle')} subtitle={user ? undefined : t('terrain.savedDesc')}>
        <Button title={t(user ? 'auth.continue' : 'auth.toSignIn')} onPress={leave} fullWidth />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('terrain.setupTitle')} subtitle={t('terrain.setupDesc')} error={error}>
      <Input label={t('terrain.name')} value={name} onChangeText={setName} error={errors.name} />
      <CitySelect label={t('terrain.city')} value={city || null} onChange={(v) => setCity(v ?? '')} error={errors.city} />
      <Input label={t('terrain.address')} value={address} onChangeText={setAddress} />
      <Input label={t('terrain.price')} value={price} onChangeText={setPrice} keyboardType="numeric" error={errors.price} />
      <View style={styles.times}>
        <Input containerStyle={styles.time} label={t('terrain.opens')} value={openTime} onChangeText={setOpenTime} keyboardType="numbers-and-punctuation" error={errors.openTime} />
        <Input containerStyle={styles.time} label={t('terrain.closes')} value={closeTime} onChangeText={setCloseTime} keyboardType="numbers-and-punctuation" error={errors.closeTime} />
      </View>

      <Text style={[styles.heading, { color: colors.text }]}>{t('terrain.photos')}</Text>
      <View style={styles.photos}>
        {photos.map((uri, index) => (
          <View key={`${index}-${uri.length}`}>
            <Image source={{ uri }} style={styles.photo} />
            <Pressable
              onPress={() => setPhotos((current) => current.filter((_, i) => i !== index))}
              accessibilityRole="button"
              accessibilityLabel={t('terrain.remove')}
              style={styles.removeHit}
            >
              <View style={[styles.removeDot, { backgroundColor: colors.surface }]}>
                <X size={14} color={colors.danger} />
              </View>
            </Pressable>
          </View>
        ))}
        {photos.length < MAX_PHOTOS ? (
          <Pressable
            onPress={() => void pickPhotos()}
            accessibilityRole="button"
            accessibilityLabel={t('terrain.addPhotos')}
            style={[styles.photo, styles.addPhoto, { borderColor: colors.border }]}
          >
            <ImagePlus size={24} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ManualBookings bookings={bookings} onChange={setBookings} />

      <Button title={t('terrain.save')} onPress={() => void submit()} loading={loading} fullWidth />
      <TextLink title={t('terrain.later')} onPress={leave} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: 12 },
  time: { flex: 1 },
  heading: { fontSize: 16, fontFamily: fontFamily.bold },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 96, height: 96, borderRadius: 12 },
  addPhoto: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  removeHit: { position: 'absolute', top: 0, end: 0, width: 44, height: 44, alignItems: 'flex-end', padding: 4 },
  removeDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
