import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { CairoText as Text } from '@/components/ui/CairoText';
import { get, post } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { resolveImageUrl } from '@/utils/image';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

type Ad = { id: number; image_url: string | null; alt: string | null; target_url: string | null };

// One random id per app run; the server stores only a keyed hash of it.
const SID = Array.from({ length: 32 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');

/**
 * One ad placement. Renders nothing when there is no running campaign (or ads are off).
 * A view counts once the ad is at least half on screen for about one second.
 */
export function AdSlot({ placement }: { placement: string }) {
  const { colors } = useTheme();
  const { user } = useAuth() as { user?: { city?: string | null } | null };
  const city = user?.city ?? undefined;
  const [ad, setAd] = useState<Ad | null>(null);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    let alive = true;
    get<{ data: Ad | null }>('/v1/ads', { params: { placement, surface: 'app', sid: SID, city } })
      .then((r) => {
        if (!alive) return;
        setLoaded(false);
        setAd(r.data ?? null);
      })
      .catch(() => alive && setAd(null));
    return () => {
      alive = false;
    };
  }, [placement, city]);

  useEffect(() => {
    if (!ad || !loaded) return undefined;
    let seenOnce = false;
    // shortcut: polls the position once a second instead of tracking scroll events; enough for a home banner.
    const timer = setInterval(() => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        const screen = Dimensions.get('window').height;
        const visible = Math.min(y + h, screen) - Math.max(y, 0);
        const half = h > 0 && visible >= h / 2;
        if (half && seenOnce) {
          clearInterval(timer);
          post(`/v1/ads/${ad.id}/impression`, { sid: SID, surface: 'app' }).catch(() => {});
        }
        seenOnce = half;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [ad, loaded]);

  const uri = resolveImageUrl(ad?.image_url);
  if (!ad || !uri) return null;

  const open = () => {
    post(`/v1/ads/${ad.id}/click`, { sid: SID, surface: 'app' }).catch(() => {});
    if (ad.target_url) Linking.openURL(ad.target_url).catch(() => {});
  };

  return (
    <View ref={ref} collapsable={false} style={[styles.wrap, { borderColor: colors.border }]}>
      <Pressable
        onPress={ad.target_url ? open : undefined}
        disabled={!ad.target_url}
        accessibilityRole={ad.target_url ? 'link' : 'image'}
        accessibilityLabel={tr('إعلان: {0}', [ad.alt ?? ''])}
      >
        <Image source={{ uri }} style={styles.image} resizeMode="cover" onLoad={() => setLoaded(true)} onError={() => setAd(null)} accessibilityIgnoresInvertColors />
      </Pressable>
      <View pointerEvents="none" style={styles.label}>
        <Text style={styles.labelText}>{tr(tr('إعلان'))}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', marginTop: 16 },
  image: { width: '100%', aspectRatio: 4 },
  label: { position: 'absolute', top: 8, start: 8, backgroundColor: 'rgba(16,20,24,0.75)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  labelText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
