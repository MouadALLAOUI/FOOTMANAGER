import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AlertTriangle, Check } from '@/components/icons';
import { CairoText as Text } from '@/components/ui/CairoText';
import { tr } from '@/i18n/tr';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

export type SubmitState = 'idle' | 'sending' | 'confirmed' | 'failed';

/** Maps a react-query mutation to the three states a person needs to see. */
export function submitState(m: { isPending: boolean; isSuccess: boolean; isError: boolean }): SubmitState {
  return m.isPending ? 'sending' : m.isSuccess ? 'confirmed' : m.isError ? 'failed' : 'idle';
}

interface Props {
  state: SubmitState;
  /** Shown when the send failed; defaults to a generic line. */
  error?: string;
  onRetry?: () => void;
}

/** One line under a form: sending… / confirmed / failed with a retry. Renders nothing while idle. */
export function SubmitStatus({ state, error, onRetry }: Props): React.JSX.Element | null {
  const { colors } = useTheme();
  if (state === 'idle') return null;

  const tone = state === 'confirmed' ? colors.success : state === 'failed' ? colors.danger : colors.textMuted;

  return (
    <View
      style={[styles.row, { borderColor: tone }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {state === 'sending' ? <ActivityIndicator size="small" color={tone} /> : null}
      {state === 'confirmed' ? <Check size={18} color={tone} /> : null}
      {state === 'failed' ? <AlertTriangle size={18} color={tone} /> : null}
      <Text style={[styles.text, { color: tone }]}>
        {state === 'sending' ? tr('جارٍ الإرسال...') : state === 'confirmed' ? tr('تم الإرسال') : (error ?? tr('تعذّر الإرسال'))}
      </Text>
      {state === 'failed' && onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.retry, { color: colors.text }]}>{tr('إعادة المحاولة')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  text: { flex: 1, fontSize: 13 },
  retry: { fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
});
