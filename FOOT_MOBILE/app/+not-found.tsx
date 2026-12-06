import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';

import { darkColors } from '@/theme/colors';
import { tr } from '@/i18n/tr';

export default function NotFound(): React.JSX.Element {
  return (
    <>
      <Stack.Screen options={{ title: tr('الصفحة غير موجودة') }} />
      <View style={styles.container}>
        <Text style={styles.title}>404</Text>
        <Text style={styles.subtitle}>{tr(tr('هذه الصفحة غير موجودة'))}</Text>
        <Link href="/(public)" style={styles.link}>
          {tr('العودة إلى الرئيسية')}
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  title: { color: darkColors.text, fontSize: 32, fontWeight: '800' },
  subtitle: { color: darkColors.textMuted, fontSize: 15 },
  link: {
    marginTop: 12,
    color: darkColors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
});
