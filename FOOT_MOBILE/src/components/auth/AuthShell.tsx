import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AlertCircle, type LucideIcon } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { Screen } from '@/components/ui/Screen';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/fonts';
import { spacing } from '@/theme/spacing';

interface Props {
  title: string;
  subtitle?: string;
  /** For status screens. The global header already shows the logo. */
  icon?: LucideIcon;
  tone?: 'default' | 'danger';
  error?: string;
  children: ReactNode;
}

// One layout for every sign-in, registration and account-status screen.
export function AuthShell({ title, subtitle, icon: Icon, tone = 'default', error, children }: Props): React.JSX.Element {
  const { colors } = useTheme();

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.head}>
            {Icon ? (
              <View style={[styles.iconCircle, { backgroundColor: tone === 'danger' ? colors.bgMuted : colors.primaryMuted }]}>
                <Icon size={32} color={tone === 'danger' ? colors.danger : colors.text} />
              </View>
            ) : null}
            <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{title}</Text>
            {subtitle ? <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text> : null}
          </View>

          {error ? (
            <View style={[styles.error, { borderColor: colors.danger, backgroundColor: colors.surface }]} accessibilityRole="alert">
              <AlertCircle size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

export function TextLink({ title, onPress }: { title: string; onPress: () => void }): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={styles.link}>
      <Text style={[styles.linkText, { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, width: '100%', maxWidth: 480, alignSelf: 'center' },
  head: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontFamily: fontFamily.extrabold, textAlign: 'center' },
  subtitle: { fontSize: 14, lineHeight: 22, fontFamily: fontFamily.regular, textAlign: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 12 },
  errorText: { flex: 1, fontSize: 13, fontFamily: fontFamily.semibold },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontSize: 14, fontFamily: fontFamily.bold, textDecorationLine: 'underline', textAlign: 'center' },
});
