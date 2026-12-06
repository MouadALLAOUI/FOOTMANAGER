import { Pressable } from 'react-native';

import { useIsFavorite, useToggleFavorite, type FavoriteType } from '@/api/favorites';
import { useAuth } from '@/auth/AuthProvider';
import { Heart } from '@/components/icons';
import { useToast } from '@/components/ui/Toast';
import { tr } from '@/i18n/tr';
import { useTheme } from '@/theme/ThemeProvider';

/** A heart that adds or removes the item from the signed-in person's favorites. Hidden when signed out. */
export function FavoriteButton({ type, id, size = 24 }: { type: FavoriteType; id: number; size?: number }): React.JSX.Element | null {
  const { isAuthenticated } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();
  const status = useIsFavorite(type, id, isAuthenticated);
  const toggle = useToggleFavorite(type, id);

  if (!isAuthenticated) return null;
  const on = status.data?.is_favorite === true;

  return (
    <Pressable
      onPress={() =>
        toggle.mutate(!on, { onError: () => toast.show(tr('تعذّر تحديث المفضلة'), 'error') })
      }
      disabled={toggle.isPending || status.isLoading}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? tr('إزالة من المفضلة') : tr('إضافة إلى المفضلة')}
      style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: toggle.isPending ? 0.5 : 1 }}
    >
      <Heart size={size} color={on ? colors.danger : colors.textMuted} fill={on ? colors.danger : 'transparent'} />
    </Pressable>
  );
}
