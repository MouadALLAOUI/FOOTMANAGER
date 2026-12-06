import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { Eye, EyeOff } from '@/components/icons';

import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';

import { useI18n } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, sizes } from '@/theme/spacing';
import { typography } from '@/theme/typography';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  containerStyle?: ViewStyle;
}

export function Input({ label, error, hint, containerStyle, editable = true, ...rest }: Props): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const { isRTL, t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);
  const hasError = !!error;
  const isLtrField =
    rest.keyboardType === 'phone-pad' ||
    rest.keyboardType === 'email-address' ||
    rest.keyboardType === 'numeric' ||
    !!rest.secureTextEntry;
  const textAlign = isLtrField ? 'left' : isRTL ? 'right' : 'left';

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={[typography.arabicLabelBold, { color: colors.text, marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }]}>
          {label}
        </Text>
      ) : null}
      <View style={styles.field}>
      <TextInput
        {...rest}
        secureTextEntry={rest.secureTextEntry && !revealed}
        editable={editable}
        autoCapitalize={rest.autoCapitalize ?? (rest.secureTextEntry ? 'none' : undefined)}
        autoCorrect={rest.autoCorrect ?? (rest.secureTextEntry ? false : undefined)}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={label ?? rest.accessibilityLabel}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: hasError ? colors.danger : focused ? (isDark ? colors.primary : colors.charcoal) : colors.border,
            borderWidth: focused ? 1.5 : 1,
            color: colors.text,
            height: sizes.inputHeight,
            textAlign,
          },
          rest.secureTextEntry ? { paddingEnd: 52 } : null,
          !editable && { opacity: 0.6 },
        ]}
      />
      {rest.secureTextEntry ? (
        <Pressable
          onPress={() => setRevealed((v) => !v)}
          style={styles.eye}
          accessibilityRole="button"
          accessibilityLabel={t(revealed ? 'auth.hidePassword' : 'auth.showPassword')}
        >
          {revealed ? <EyeOff size={20} color={colors.textMuted} /> : <Eye size={20} color={colors.textMuted} />}
        </Pressable>
      ) : null}
      </View>
      {hasError ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: 4, textAlign: isRTL ? 'right' : 'left' }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4, textAlign: isRTL ? 'right' : 'left' }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 0 },
  field: { justifyContent: 'center' },
  eye: { position: 'absolute', end: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: fontFamily.semibold,
  },
});
