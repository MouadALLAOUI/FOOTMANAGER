import type { ReactNode } from 'react';
import { Modal as RNModal, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/spacing';
import { shadows } from '@/theme/shadows';

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  style?: ViewStyle;
  /** a sheet from the bottom edge whose children lay themselves out */
  bottom?: boolean;
}

export function Modal({ visible, onClose, title, children, style, bottom }: Props): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <RNModal visible={visible} transparent animationType={bottom ? 'slide' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} />
      <View style={[styles.centered, bottom && styles.bottom]} pointerEvents="box-none">
        <View style={[styles.sheet, { backgroundColor: colors.surface }, shadows.lg, bottom && styles.bottomSheet, style]}>
          {title ? (
            <Text style={[styles.title, { color: colors.text, borderBottomColor: colors.border }]}>{title}</Text>
          ) : null}
          {bottom ? children : <View style={styles.content}>{children}</View>}
        </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  bottom: { justifyContent: 'flex-end', padding: 0 },
  bottomSheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, maxHeight: '92%' },
  sheet: {
    width: '100%',
    maxWidth: 480,
    borderRadius: radius.xl,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: { padding: spacing.lg },
});
