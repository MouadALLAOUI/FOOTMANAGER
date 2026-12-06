import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { SceneName } from '@/components/art/Art';
import { ThemedArt } from '@/components/art/variants';
import { spacing } from '@/theme/spacing';
import type { IconName } from '@/components/icons';
import { AppText } from './AppText';
import { Button, type ButtonVariant } from './Button';

/** The empty-state drawing that matches what is missing. */
function sceneFor(icon: unknown): SceneName {
  const name = typeof icon === 'string' ? icon : '';
  if (/tournament|trophy|ranking/.test(name)) return 'emptyTrophy';
  if (/booking|calendar|fixtures|reservation|availability/.test(name)) return 'emptyCalendar';
  if (/team|player|squad|profile|users/.test(name)) return 'emptyTeam';
  if (/news|messages|announce|notification/.test(name)) return 'news';
  return 'emptyGoal';
}

interface Props {
  title?: string;
  description?: string;
  icon?: ReactNode | IconName;
  illustration?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: ButtonVariant;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  secondaryActionVariant?: ButtonVariant;
  style?: ViewStyle;
  actionLoading?: boolean;
}

export function EmptyState({
  title,
  description,
  icon,
  illustration,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionVariant = 'ghost',
  style,
  actionLoading = false,
}: Props): React.JSX.Element {
  const renderVisual = () => (
    <View style={styles.illustrationNode}>{illustration ?? <ThemedArt scene={sceneFor(icon)} width={180} />}</View>
  );

  return (
    <View style={[styles.container, style]} accessibilityRole="summary">
      {renderVisual()}

      {title ? (
        <AppText variant="h2" style={styles.title}>
          {title}
        </AppText>
      ) : null}

      {description ? (
        <AppText variant="body" muted style={styles.desc}>
          {description}
        </AppText>
      ) : null}

      {actionLabel && onAction ? (
        <View style={styles.actions}>
          <Button
            title={actionLabel}
            onPress={onAction}
            variant={actionVariant}
            size="md"
            loading={actionLoading}
            disabled={actionLoading}
          />
        </View>
      ) : null}

      {secondaryActionLabel && onSecondaryAction ? (
        <View style={styles.secondary}>
          <Button
            title={secondaryActionLabel}
            onPress={onSecondaryAction}
            variant={secondaryActionVariant}
            size="md"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  illustrationNode: {
    marginBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { textAlign: 'center', fontWeight: '700' },
  desc: { textAlign: 'center', lineHeight: 22, maxWidth: 300 },
  actions: { marginTop: spacing.md },
  secondary: { marginTop: spacing.xs },
});

