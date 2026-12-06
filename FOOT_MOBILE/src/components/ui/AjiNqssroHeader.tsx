import React, { useState } from 'react';
import { Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CairoText as Text } from '@/components/ui/CairoText';
import { fontFamily } from '@/theme/fonts';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  Flame,
  Home,
  MapPin,
  Menu,
  Trophy,
  User,
  X,
} from '@/components/icons';
import { LogoPlaceholder } from './LogoPlaceholder';
import { useTheme } from '@/theme/ThemeProvider';
import { tr } from '@/i18n/tr';

interface AjiNqssroHeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  title?: string;
  subtitle?: string;
  titleIcon?: React.ReactNode;
  showMenu?: boolean;
  rightAction?: React.ReactNode;
}

// One header for every screen: the logo always sits at the start edge, the back
// button, menu and custom action sit at the end edge, and the title (if any) is below.
export function AjiNqssroHeader({
  showBack = false,
  onBack,
  title,
  subtitle,
  titleIcon,
  showMenu = false,
  rightAction,
}: AjiNqssroHeaderProps): React.JSX.Element {
  const router = useRouter();
  const { colors } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const navigateTo = (path: string) => {
    setIsMenuOpen(false);
    router.push(path as any);
  };

  return (
    <View style={styles.headerContainer}>
      <View style={styles.topRow}>
        <View style={styles.logoSlot}>
          <LogoPlaceholder size={36} />
        </View>

        <View style={styles.actionSlot}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              accessibilityLabel={tr('رجوع')}
              accessibilityRole="button"
            >
              <ArrowRight size={20} color={colors.charcoal} />
            </TouchableOpacity>
          )}

          {showMenu && (
            <TouchableOpacity
              style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setIsMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={tr('القائمة')}
            >
              <Menu size={20} color={colors.charcoal} />
            </TouchableOpacity>
          )}

          {rightAction}
        </View>
      </View>

      {/* Screen Title & Subtitle (Optional) */}
      {title ? (
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            {titleIcon && <View style={styles.titleIconWrap}>{titleIcon}</View>}
            <Text style={[styles.titleText, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
          {subtitle ? <Text style={[styles.subtitleText, { color: colors.textMuted }]}>{subtitle}</Text> : null}
        </View>
      ) : null}

      {/* Drawer Menu Modal */}
      <Modal
        visible={isMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMenuOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsMenuOpen(false)}
        >
          <View style={[styles.drawerContent, { backgroundColor: colors.surface }]}>
            {/* Drawer Header */}
            <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => setIsMenuOpen(false)}
                style={[styles.closeBtn, { backgroundColor: colors.bgMuted }]}
                accessibilityRole="button"
                accessibilityLabel={tr('إغلاق')}
              >
                <X size={20} color={colors.text} />
              </TouchableOpacity>
              <LogoPlaceholder size={32} />
            </View>

            {/* Menu Links */}
            <View style={styles.menuList}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('الرئيسية'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: 'rgba(168, 255, 36, 0.15)' }]}>
                    <Home size={18} color={colors.charcoal} />
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)/stadiums')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('الملاعب'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: '#E0F2FE' }]}>
                    <MapPin size={18} color="#0284C7" />
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)/challenges')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('التحديات'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: '#FFEDD5' }]}>
                    <Flame size={18} color="#EA580C" />
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)/tournaments')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('البطولات'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: '#FEF3C7' }]}>
                    <Trophy size={18} color="#D97706" />
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)/book-match')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('حجز موعد'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: 'rgba(168, 255, 36, 0.15)' }]}>
                    <Calendar size={18} color={colors.charcoal} />
                  </View>
                </View>
              </TouchableOpacity>

              <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/(public)/profile')}
              >
                <ChevronLeft size={18} color={colors.textSubtle} />
                <View style={styles.menuItemLabelWrap}>
                  <Text style={[styles.menuItemText, { color: colors.text }]}>{tr(tr('حسابي'))}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: colors.bgMuted }]}>
                    <User size={18} color={colors.textMuted} />
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Bottom Drawer Actions: sign in and sign up live here, not in the header */}
            <View style={[styles.drawerFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.drawerLoginBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                onPress={() => navigateTo('/(auth)')}
              >
                <Text style={[styles.drawerLoginText, { color: colors.text }]}>{tr(tr('تسجيل الدخول'))}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.drawerRegisterBtn, { backgroundColor: colors.primary }]}
                onPress={() => navigateTo('/(auth)/register')}
              >
                <Text style={[styles.drawerRegisterText, { color: colors.charcoal }]}>{tr(tr('حساب جديد'))}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  logoSlot: {
    minHeight: 48,
    justifyContent: 'center',
  },
  actionSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    minHeight: 48,
  },
  // 44px: the minimum touch target on iOS (44pt) and close to Android's 48dp.
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSection: {
    marginTop: 10,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleIconWrap: {
    marginLeft: 6,
  },
  titleText: {
    fontSize: 20,
    fontFamily: fontFamily.black,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 13,
    fontFamily: fontFamily.regular,
    textAlign: 'center',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 20, 24, 0.6)',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  drawerContent: {
    width: '78%',
    maxWidth: 320,
    height: '100%',
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 24,
    shadowColor: '#101418',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 12,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 20,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuList: {
    flex: 1,
    gap: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  menuItemLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontFamily: fontFamily.bold,
  },
  menuIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuDivider: {
    height: 1,
    marginVertical: 10,
  },
  drawerFooter: {
    paddingTop: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  drawerLoginBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  drawerLoginText: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
  },
  drawerRegisterBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  drawerRegisterText: {
    fontSize: 14,
    fontFamily: fontFamily.extrabold,
  },
});
