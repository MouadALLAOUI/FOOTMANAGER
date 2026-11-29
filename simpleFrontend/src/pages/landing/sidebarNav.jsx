import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Settings,
  Smartphone,
  Sun,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import { useAuth, homeForRole } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useNotificationUnreadCount } from '../../api/queries'
import { triggerPwaInstall, isStandalone } from './pwaHelper'

function getSettingsPath(role) {
  if (role === 'admin' || role === 'sub_admin') return '/admin/settings'
  if (role === 'terrain_owner') return '/terrain/settings'
  if (role === 'player') return '/player/settings'
  if (role === 'committee') return '/committee/settings'
  return '/dashboard/settings'
}

function getRoleLabel(role) {
  if (role === 'admin') return 'مدير المنصة'
  if (role === 'manager') return 'مسير فريق'
  if (role === 'committee') return 'لجنة تنظيمية'
  if (role === 'terrain_owner') return 'صاحب ملعب'
  return 'لاعب'
}

// A navigation row in the drawer: one destination, one line.
function NavRow({ icon: Icon, label, active, onClick, live }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
        active
          ? 'bg-lime/25 dark:bg-[#D0FF38]/20 text-lime-ink dark:text-[#D0FF38]'
          : 'text-ink dark:text-on-ink hover:bg-paper dark:hover:bg-[#252B27]'
      }`}
    >
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${
          active
            ? 'bg-lime text-lime-ink dark:bg-[#D0FF38] dark:text-ink'
            : 'bg-paper dark:bg-[#252B27] text-muted dark:text-[#B2B9B3]'
        }`}
      >
        <Icon className="size-4" />
      </span>
      <span className="flex-1 text-start">{label}</span>
      {live && (
        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-black text-rose-600 dark:text-rose-400">
          مباشر
        </span>
      )}
    </button>
  )
}

// A square action tile used for account and appearance actions.
function DrawerTile({ icon: Icon, label, onClick, badge, tone = 'default' }) {
  const tones = {
    default: 'bg-white dark:bg-[#252B27] text-ink dark:text-on-ink border border-line dark:border-[#303832] hover:bg-paper dark:hover:bg-[#303832]',
    primary: 'bg-lime dark:bg-[#D0FF38] text-lime-ink hover:brightness-105',
    danger: 'bg-rose-500/10 text-[#D93636] dark:text-[#FF6868] hover:bg-rose-500/15',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex min-h-16 flex-col items-start justify-between gap-2 rounded-2xl p-3 text-start text-xs font-black transition-colors cursor-pointer ${tones[tone]}`}
    >
      <Icon className="size-5" aria-hidden="true" />
      <span>{label}</span>
      {badge > 0 && (
        <span className="absolute end-2 top-2 min-w-5 rounded-full bg-[#D92D20] px-1.5 text-center text-[10px] font-black leading-5 text-white">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  )
}

export default function SidebarNav({ isOpen, onClose, onOpenNotifications }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, toggleTheme, isDark } = useTheme()

  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)

  // Notifications unread count
  const { data: unreadData } = useNotificationUnreadCount({
    refetchInterval: 60_000,
    enabled: Boolean(user),
  })
  const unread = unreadData?.unread_count || 0

  // Mount/unmount animation management
  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true))
      })
      return () => cancelAnimationFrame(raf)
    }
    setVisible(false)
    const timer = setTimeout(() => setMounted(false), 300)
    return () => clearTimeout(timer)
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    if (!mounted) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mounted, onClose])

  // Lock body scroll while open
  useEffect(() => {
    if (!mounted) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [mounted])

  const handleNav = (to) => {
    onClose()
    if (!to) return
    if (location.pathname === to) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    navigate(to)
  }

  const handleLogout = async () => {
    try {
      onClose()
      if (logout) await logout()
      navigate('/')
    } catch {}
  }

  if (!mounted || typeof document === 'undefined') return null

  // Check active navigation link
  const isItemActive = (to, exact = false) => {
    if (exact) return location.pathname === to
    return location.pathname.startsWith(to)
  }

  return createPortal(
    <div
      role="region"
      aria-label="القائمة الجانبية"
      className={`fixed inset-0 z-[var(--z-drawer)] transition-opacity duration-300 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* 1. Backdrop Overlay */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 2. Slide-in Drawer from Right in RTL (start-0) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الرئيسية"
        className={`fixed inset-y-0 start-0 flex h-[100dvh] w-[82vw] max-w-[340px] sm:w-80 flex-col bg-white dark:bg-[#1B201D] text-ink dark:text-on-ink shadow-2xl transition-transform duration-300 ease-out select-none border-e border-line dark:border-[#303832] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Dark Green Premium Header Section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0D2418] to-[#08170F] text-white p-4.5 pt-[calc(1.125rem+var(--safe-top-offset,0px))] border-b border-[#179955]/30">
          {/* Subtle Glow */}
          <div
            className="absolute -end-10 -top-10 size-32 rounded-full bg-lime/15 blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-2.5 group"
              aria-label="الصفحة الرئيسية - أجي نقصرو"
            >
              <img
                src="/logo.jpeg"
                alt="شعار أجي نقصرو"
                className="h-9 w-auto aspect-[3/2] shrink-0 rounded-lg bg-white object-contain ring-2 ring-lime/50 shadow-md transition-transform group-hover:scale-105"
              />
              <div className="min-w-0">
                <span className="block text-base font-black tracking-tight text-white leading-tight">
                  أجي نقصرو
                </span>
                <span className="block text-[10px] font-bold text-[#D0FF38] truncate">
                  الكرة تجمعنا... مباريات وبطولات
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق القائمة"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Body: compact so that everything fits a phone screen; scrolls only on very small devices */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-4 no-scrollbar">
          {/* SECTION A: browse */}
          <section aria-labelledby="section-a-heading" className="space-y-1">
            <h2 id="section-a-heading" className="px-2 pb-0.5 text-[11px] font-black text-muted dark:text-[#B2B9B3]">
              اكتشف المنصة
            </h2>
            <NavRow icon={Home} label="الرئيسية" active={isItemActive('/', true)} onClick={() => handleNav('/')} />
            <NavRow icon={Trophy} label="البطولات" active={isItemActive('/tournaments')} onClick={() => handleNav('/tournaments')} />
            <NavRow
              icon={CalendarDays}
              label="المباريات"
              live
              active={isItemActive('/matches')}
              onClick={() => handleNav('/matches')}
            />
            <NavRow icon={MapPin} label="الملاعب" active={isItemActive('/fields')} onClick={() => handleNav('/fields')} />
          </section>

          {/* SECTION B: account */}
          <section aria-labelledby="section-b-heading" className="space-y-2">
            <h2 id="section-b-heading" className="px-2 pb-0.5 text-[11px] font-black text-muted dark:text-[#B2B9B3]">
              حسابك
            </h2>

            {user ? (
              <div className="flex items-center gap-3 rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] p-3">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="size-10 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-sm font-black text-lime-ink">
                    {user.name?.trim()?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-ink dark:text-on-ink">{user.name}</p>
                  <p className="text-[11px] font-bold text-muted dark:text-[#B2B9B3]">{getRoleLabel(user.role)}</p>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] p-3 text-xs font-bold text-muted dark:text-[#B2B9B3]">
                سجّل دخولك لمتابعة مبارياتك وإدارة فريقك.
              </p>
            )}

            {user ? (
              <div className="grid grid-cols-2 gap-2">
                <DrawerTile
                  icon={LayoutDashboard}
                  label="لوحة التحكم"
                  tone="primary"
                  onClick={() => handleNav(homeForRole(user.role))}
                />
                <DrawerTile
                  icon={Bell}
                  label="الإشعارات"
                  badge={unread}
                  onClick={() => {
                    onClose()
                    if (onOpenNotifications) onOpenNotifications()
                  }}
                />
                <DrawerTile icon={Settings} label="الإعدادات" onClick={() => handleNav(getSettingsPath(user.role))} />
                <DrawerTile icon={LogOut} label="تسجيل الخروج" tone="danger" onClick={handleLogout} />
              </div>
            ) : (
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink dark:bg-[#252B27] px-4 text-sm font-black text-white transition-colors hover:brightness-110 cursor-pointer"
                >
                  <LogIn className="size-4 text-lime" />
                  <span>تسجيل الدخول</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/register-player')}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-lime dark:bg-[#D0FF38] px-4 text-sm font-black text-lime-ink transition-colors hover:brightness-105 cursor-pointer"
                >
                  <Zap className="size-4" />
                  <span>سجّل كلاعب</span>
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Footer: appearance and install, always visible */}
        <div className="grid grid-cols-2 gap-2 border-t border-line dark:border-[#303832] bg-paper/60 dark:bg-[#161B18]/60 p-3">
          <DrawerTile
            icon={isDark ? Sun : Moon}
            label={isDark ? 'الوضع النهاري' : 'الوضع الداكن'}
            onClick={toggleTheme}
          />
          {!isStandalone() ? (
            <DrawerTile
              icon={Smartphone}
              label="تثبيت التطبيق"
              onClick={() => {
                onClose()
                triggerPwaInstall()
              }}
            />
          ) : (
            <span aria-hidden="true" />
          )}
        </div>
      </aside>
    </div>,
    document.body
  )
}
