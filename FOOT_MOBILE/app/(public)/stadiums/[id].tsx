import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { isApiError, getUserMessage } from '@/api/errors';
import { useConfirmBooking, usePublicStadium, useStadiumSlots, type BookingConfirmResponse, type StadiumApiItem } from '@/api/stadiums';
import { useAuth } from '@/auth/AuthProvider';
import { DateStrip, ltr, ReservationList, SectionTitle, SlotGrid } from '@/components/booking/PitchBooking';
import { ThemedArt } from '@/components/art/variants';
import { Calendar, CalendarCheck, Check, Clock, ExternalLink, MapPin, Share2, Users } from '@/components/icons';
import { stadiumTypeLabel } from '@/components/stadium/StadiumCard';
import { PageBackdrop } from '@/components/ui/PageBackdrop';
import { CairoText as Text } from '@/components/ui/CairoText';
import { useI18n } from '@/i18n/I18nProvider';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { BOOKING_MINUTES, bookableStarts, endOf, isoDate, reservations } from '@/utils/bookingSlots';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';
import { FavoriteButton } from '@/components/favorites/FavoriteButton';

const DAYS_AHEAD = 14;

// Pitch details and booking on one page. Every value comes from the API; missing values are not shown.
export default function PitchBookingScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = usePublicStadium(id);
  const pitch = data?.data;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  if (isError || !pitch) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={[styles.note, { color: colors.textMuted }]}>{t('pitch.loadFailed')}</Text>
        <Pressable onPress={() => void refetch()} accessibilityRole="button" style={styles.linkRow}>
          <Text style={[styles.link, { color: colors.text }]}>{t('pitch.retry')}</Text>
        </Pressable>
      </View>
    );
  }

  // Keyed so a different pitch starts with a fresh selection.
  return <Booking key={pitch.id} pitch={pitch} />;
}

function Booking({ pitch }: { pitch: StadiumApiItem }): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, locale } = useI18n();
  const { isAuthenticated } = useAuth();

  const days = useMemo(() => {
    const today = new Date();
    return Array.from({ length: DAYS_AHEAD }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  }, []);
  const [date, setDate] = useState(() => isoDate(days[0]));
  const [start, setStart] = useState<string | null>(null);
  const [failure, setFailure] = useState('');
  const [booked, setBooked] = useState<BookingConfirmResponse['data'] | null>(null);
  // isPending only flips on the next render; the ref stops a second tap before that.
  const sending = useRef(false);

  const slotsQuery = useStadiumSlots(pitch.id, date);
  const slots = slotsQuery.data?.slots ?? [];
  const closed = slotsQuery.data?.terrain_closed || pitch.is_available === false;
  const starts = closed ? [] : bookableStarts(slots, date, new Date());
  // A refresh can take the chosen hour away; a selection only counts while it is still offered.
  const chosen = start && starts.includes(start) ? start : null;
  const expired = start !== null && chosen === null && !slotsQuery.isFetching && !booked;

  // The server charges a booking from these two fields, whatever price_per_hour says.
  const price = pitch.price_per_team ?? pitch.total_price ?? null;
  const priceColor = isDark ? colors.primary : colors.text;
  const priceText = price != null ? ltr(`${price} DH`) : t('pitch.noPrice');

  const confirm = useConfirmBooking();

  const choose = (value: string) => {
    setStart(value);
    setFailure('');
    setBooked(null);
  };

  const changeDate = (value: string) => {
    setDate(value);
    setStart(null);
    setFailure('');
    setBooked(null);
  };

  const submit = () => {
    if (!chosen || sending.current) return;
    if (!isAuthenticated) {
      router.push('/(auth)' as never);
      return;
    }
    sending.current = true;
    setFailure('');
    confirm.mutate(
      { terrain_id: pitch.id, booking_type: 'match', booking_date: date, start_time: chosen, end_time: endOf(chosen) },
      {
        onSuccess: (response) => {
          setBooked(response.data);
          setStart(null);
        },
        onError: (error) => {
          if (isApiError(error) && error.kind === 'forbidden') setFailure(t('pitch.forbidden'));
          // The request may have reached the server before the connection dropped.
          else if (isApiError(error) && (error.kind === 'network' || error.kind === 'timeout')) setFailure(t('pitch.unknownResult'));
          else setFailure(getUserMessage(error));
        },
        onSettled: () => {
          sending.current = false;
        },
      },
    );
  };

  const dateLabel = days
    .find((day) => isoDate(day) === date)
    ?.toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale, { weekday: 'long', day: 'numeric', month: 'long' });

  const location = [pitch.address, pitch.city].filter(Boolean).join(tr('، '));
  const facts = [
    pitch.player_format,
    stadiumTypeLabel(pitch.type),
    pitch.is_covered == null ? null : t(pitch.is_covered ? 'pitch.covered' : 'pitch.outdoor'),
    ...(pitch.facilities ?? []),
  ].filter((fact): fact is string => !!fact);

  const share = () =>
    void Share.share({ message: [pitch.name, location, pitch.google_maps_url].filter(Boolean).join('\n') }).catch(() => {});

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Gallery pitch={pitch} />

        <View style={styles.headRow}>
          <View style={styles.headText}>
            <Text style={[styles.name, { color: colors.text }]}>{pitch.name}</Text>
            {location ? (
              <View style={styles.row}>
                <MapPin size={16} color={colors.textMuted} />
                <Text style={[styles.note, styles.shrink, { color: colors.textMuted }]}>{location}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.priceBox}>
            <Text style={[styles.price, { color: priceColor }]}>{priceText}</Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>{t('pitch.per60')}</Text>
            <FavoriteButton type="stadium" id={pitch.id} />
          </View>
        </View>

        <View style={styles.wrap}>
          {pitch.capacity != null ? (
            <View style={[styles.fact, { borderColor: colors.border }]}>
              <Users size={14} color={colors.textMuted} />
              <Text style={[styles.small, { color: colors.textMuted }]}>{`${pitch.capacity} ${t('pitch.players')}`}</Text>
            </View>
          ) : null}
          {facts.map((fact) => (
            <View key={fact} style={[styles.fact, { borderColor: colors.border }]}>
              <Text style={[styles.small, { color: colors.textMuted }]}>{fact}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          {pitch.google_maps_url ? (
            <Pressable onPress={() => void Linking.openURL(pitch.google_maps_url as string)} accessibilityRole="link" style={styles.linkRow}>
              <ExternalLink size={16} color={colors.text} />
              <Text style={[styles.link, { color: colors.text }]}>{t('pitch.map')}</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={share} accessibilityRole="button" style={styles.linkRow}>
            <Share2 size={16} color={colors.text} />
            <Text style={[styles.link, { color: colors.text }]}>{t('pitch.share')}</Text>
          </Pressable>
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <SectionTitle icon={Calendar} title={t('pitch.chooseDate')} />
          <DateStrip days={days} value={date} onChange={changeDate} />
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <SectionTitle icon={Clock} title={t('pitch.times')} />
          <SlotGrid
            starts={starts}
            value={chosen}
            onChange={choose}
            loading={slotsQuery.isLoading}
            failed={slotsQuery.isError}
            onRetry={() => void slotsQuery.refetch()}
            emptyText={closed ? slotsQuery.data?.closure_reason || t('pitch.closed') : t('pitch.noTimes')}
          />
          {expired ? <Text style={[styles.note, { color: colors.danger }]}>{t('pitch.expired')}</Text> : null}
        </View>

        {slotsQuery.data && !slotsQuery.isError ? (
          <View style={[styles.section, { borderTopColor: colors.border }]}>
            <SectionTitle icon={Users} title={t('pitch.otherBookings')} />
            <ReservationList items={reservations(slots)} />
          </View>
        ) : null}
      </ScrollView>

      {/* Outside the scroll view, so it sits above the tab bar without covering content. */}
      <View style={[styles.footer, { backgroundColor: colors.bg, borderTopColor: colors.border }]}>
        {booked ? (
          <View style={styles.result} accessibilityLiveRegion="polite">
            <Check size={20} color={colors.text} />
            <View style={styles.headText}>
              <Text style={[styles.strong, { color: colors.text }]}>
                {t(booked.status === 'pending' ? 'pitch.requestSent' : 'pitch.bookingDone')}
              </Text>
              <Pressable onPress={() => router.push('/(manager)/bookings' as never)} accessibilityRole="link" style={styles.linkRow}>
                <Text style={[styles.link, { color: colors.text }]}>{t('pitch.myBookings')}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {failure ? (
          <Text style={[styles.note, { color: colors.danger }]} accessibilityLiveRegion="polite">{failure}</Text>
        ) : null}

        {chosen ? (
          <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.headText}>
              <Text style={[styles.strong, { color: colors.text }]}>{dateLabel}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {`${ltr(`${chosen} - ${endOf(chosen)}`)} (${BOOKING_MINUTES} ${t('pitch.minutes')})`}
              </Text>
            </View>
            <View style={styles.priceBox}>
              <Text style={[styles.strong, { color: priceColor }]}>{priceText}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{t('pitch.total')}</Text>
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={submit}
          disabled={!chosen || confirm.isPending}
          accessibilityRole="button"
          accessibilityState={{ disabled: !chosen, busy: confirm.isPending }}
          style={[styles.button, { backgroundColor: chosen ? colors.primary : colors.bgMuted }]}
        >
          {confirm.isPending ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <>
              <CalendarCheck size={20} color={chosen ? colors.textOnPrimary : colors.textMuted} />
              <Text style={[styles.buttonText, { color: chosen ? colors.textOnPrimary : colors.textMuted }]}>
                {t(chosen && !isAuthenticated ? 'pitch.signInToBook' : 'pitch.bookNow')}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Gallery({ pitch }: { pitch: StadiumApiItem }): React.JSX.Element {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [index, setIndex] = useState(0);

  // The server sends images as objects; the cover is the fallback.
  const gallery = (pitch.images ?? [])
    .map((image) => resolveImageUrl(typeof image === 'string' ? image : image.image_url))
    .filter((url): url is string => !!url);
  const cover = resolveImageUrl(pitch.cover_image_url);
  const photos = gallery.length > 0 ? gallery : cover ? [cover] : [];
  const current = Math.min(index, photos.length - 1);

  return (
    <View style={[styles.gallery, { backgroundColor: colors.bgMuted }]}>
      {photos.length > 0 ? (
        <Pressable
          onPress={() => setIndex((current + 1) % photos.length)}
          disabled={photos.length < 2}
          accessibilityRole="imagebutton"
          accessibilityLabel={`${t('pitch.photo')} ${current + 1} / ${photos.length}`}
          style={styles.fill}
        >
          <Image source={{ uri: photos[current] }} style={styles.fill} resizeMode="cover" />
        </Pressable>
      ) : (
        <ThemedArt scene="pitch" width="100%" height="100%" />
      )}
      {photos.length > 1 ? (
        <View style={[styles.counter, { backgroundColor: colors.charcoal }]} pointerEvents="none">
          <Text style={[styles.small, { color: colors.textOnDark }]}>{ltr(`${current + 1} / ${photos.length}`)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  content: { padding: 16, gap: 12 },
  gallery: { height: 180, borderRadius: 18, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  counter: { position: 'absolute', bottom: 10, start: 10, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2 },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headText: { flex: 1, alignItems: 'flex-start' },
  priceBox: { alignItems: 'flex-end' },
  name: { fontSize: 20, fontFamily: fontFamily.black },
  price: { fontSize: 22, fontFamily: fontFamily.black },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  actions: { flexDirection: 'row', gap: 24 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  link: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline' },
  section: { borderTopWidth: 1, paddingTop: 12, gap: 10 },
  note: { fontSize: 13, lineHeight: 20, fontFamily: fontFamily.semibold },
  small: { fontSize: 12, fontFamily: fontFamily.semibold },
  strong: { fontSize: 15, fontFamily: fontFamily.bold },
  footer: { borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  button: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16 },
  buttonText: { fontSize: 16, fontFamily: fontFamily.black },
});
