import React from 'react';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { get } from '@/api/client';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { resolveImageUrl } from '@/utils/image';
import { tr } from '@/i18n/tr';

type Sponsor = { id: number; name: string; logo_url: string | null; link: string | null; level: string | null };

/**
 * The tournament's sponsors. Renders nothing when there are none; the server already hides
 * admin agreements while sponsorship display is off or outside their period.
 */
export function SponsorsStrip({ tournamentId }: { tournamentId: number | string }): React.JSX.Element | null {
  const { colors } = useTheme();
  const { data } = useQuery({
    queryKey: ['public', 'tournament-sponsors', String(tournamentId)],
    queryFn: () => get<{ data: Sponsor[] }>(`/v1/tournaments/${tournamentId}/sponsors`, { auth: false }),
    staleTime: 10 * 60 * 1000,
  });

  const sponsors = data?.data ?? [];
  if (sponsors.length === 0) return null;

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.textMuted }]}>{tr(tr('برعاية'))}</Text>
      <View style={styles.row}>
        {sponsors.map((s) => {
          const logo = resolveImageUrl(s.logo_url);
          // Only web links open; anything else is shown but not tappable.
          const link = s.link && /^https?:\/\//i.test(s.link) ? s.link : null;
          return (
            <Pressable
              key={s.id}
              disabled={!link}
              onPress={() => link && Linking.openURL(link).catch(() => {})}
              accessibilityRole={link ? 'link' : 'text'}
              accessibilityLabel={tr('الراعي {0}', [s.name])}
              style={styles.item}
            >
              {logo ? (
                <Image source={{ uri: logo }} style={styles.logo} resizeMode="contain" />
              ) : (
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                  {s.name}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 16 },
  title: { fontFamily: fontFamily.bold, fontSize: 13, marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { minWidth: 72, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 88, height: 44 },
  name: { fontFamily: fontFamily.bold, fontSize: 14, maxWidth: 120, textAlign: 'center' },
});
