import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Calendar, Flame, Trophy, type LucideIcon } from '@/components/icons';
import { useTheme } from '@/theme/ThemeProvider';

interface Action {
  title: string;
  subtitle: string;
  route: '/(public)/stadiums' | '/(public)/challenges' | '/(public)/tournaments';
  Icon: LucideIcon;
}

// One accent (lime) on neutral surfaces: the three actions differ by icon, not by colour.
const ACTIONS: Action[] = [
  { title: 'حجز ملعب', subtitle: 'اختار الملعب والنهار والساعة', route: '/(public)/stadiums', Icon: Calendar },
  { title: 'تحدي فريق', subtitle: 'تحدَّ فريقاً أو ابحث عن خصم', route: '/(public)/challenges', Icon: Flame },
  { title: 'البطولات', subtitle: 'المباريات والنتائج والترتيب', route: '/(public)/tournaments', Icon: Trophy },
];

export function ActionCategoryCards(): React.JSX.Element {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  // Lime icons on light surfaces fail non-text contrast; use dark ink there.
  const iconColor = isDark ? colors.primary : colors.text;

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>شنو باغي دير؟</Text>

      <View style={styles.row}>
        {ACTIONS.map(({ title, subtitle, route, Icon }) => (
          <TouchableOpacity
            key={route}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            activeOpacity={0.88}
            onPress={() => router.push(route as any)}
            accessibilityRole="button"
            accessibilityLabel={title}
          >
            <View style={[styles.iconWrap, { backgroundColor: colors.primaryMuted }]}>
              <Icon size={20} color={iconColor} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.cardSubtitle, { color: colors.textMuted }]} numberOfLines={2}>
              {subtitle}
            </Text>
            <View style={[styles.arrow, { borderColor: colors.border }]}>
              <ArrowLeft size={14} color={iconColor} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 16, marginTop: 22 },
  sectionTitle: { fontSize: 18, fontFamily: fontFamily.black, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  card: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 12, gap: 6, minHeight: 150 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, fontFamily: fontFamily.black, marginTop: 4 },
  cardSubtitle: { fontSize: 11, lineHeight: 16, fontFamily: fontFamily.regular },
  arrow: {
    marginTop: 'auto',
    alignSelf: 'flex-start',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
