import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Bell,
  Menu,
  Moon,
  Sun,
  LayoutDashboard,
  Smartphone,
  LogOut,
  LogIn,
  UserPlus,
  Shield,
  User as UserIcon,
  X,
  ChevronLeft,
  Zap,
} from 'lucide-react'
import { useAuth, homeForRole } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useNotificationUnreadCount } from '../../api/queries'
import { triggerPwaInstall, isStandalone } from './pwaHelper'
import NotificationSheet from './notificationSheet'
import SidebarNav from './sidebarNav'

export default function MainHeader({ theme = 'dark', onToggleTheme, transparent = false }) {
  const { theme: ctxTheme, toggleTheme: ctxToggleTheme, isDark: ctxIsDark } = useTheme()
  const activeTheme = ctxTheme || theme
  const isDark = ctxIsDark !== undefined ? ctxIsDark : (theme === 'dark')
  const handleToggle = onToggleTheme || ctxToggleTheme
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Real notifications (only when user is authenticated)
  const { data: unreadData } = useNotificationUnreadCount({
    refetchInterval: 60_000,
    enabled: Boolean(user),
  })
  const unread = unreadData?.unread_count || 0

  const handleLogout = async () => {
    try {
      if (logout) await logout()
      setAccountMenuOpen(false)
      navigate('/')
    } catch {}
  }

  // isDark resolved from ThemeContext

  // User Initials or Avatar
  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : null

  return (
    <header
      style={{ paddingTop: "var(--safe-top-offset, 0px)" }}
      className={`w-full max-w-full overflow-visible transition-colors ${
        transparent
          ? 'relative z-[var(--z-header)] h-14 min-h-[56px] max-h-[56px] bg-transparent border-b border-white/10 text-white'
          : `sticky top-0 z-[var(--z-header)] h-14 min-h-[56px] max-h-[56px] ${
              isDark
                ? 'bg-[#1B201D] border-b border-[#303832] shadow-sm'
                : 'bg-white border-b border-line shadow-sm'
            }`
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* 1. الشعار مع الاسم (Logo with Name) */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 sm:gap-3 shrink-0"
          aria-label="الصفحة الرئيسية - أجي نقصرو"
        >
          <img
            src="/logo.jpeg"
            alt="شعار منصة أجي نقصرو"
            className="h-9 sm:h-10 w-auto aspect-[3/2] shrink-0 rounded-lg bg-white object-contain shadow-emerald-600/30 ring-2 ring-emerald-500/30 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col">
            <span
              className={`text-base sm:text-lg font-black tracking-tight ${
                transparent || isDark ? 'text-white' : 'text-ink'
              }`}
            >
              أجي نقصرو
            </span>
            <span
              className={`hidden text-[10px] font-bold sm:block ${
                transparent || isDark ? 'text-[#D0FF38]' : 'text-muted'
              }`}
            >
              منصة دوريات كرة القدم وملاعب القرب
            </span>
          </div>
        </Link>

        {/* 2. الإشعارات وصورة الحساب (Notifications & Account Avatar) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* الإشعارات (Notifications Bell) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/login')
                  return
                }
                setNotifOpen((v) => !v)
                setAccountMenuOpen(false)
                setSidebarOpen(false)
              }}
              aria-label="الإشعارات والتنبيهات"
              className={`relative grid size-10 place-items-center rounded-lg border transition-[color,background-color,border-color,opacity,transform,box-shadow] cursor-pointer ${
                transparent
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/20 backdrop-blur-xs'
                  : isDark
                  ? 'border-[#303832] bg-[#252B27] text-[#B2B9B3] hover:text-on-ink'
                  : 'border-line bg-paper-2 text-ink hover:text-black'
              }`}
            >
              <Bell className="size-4.5" />
              {unread > 0 && (
                <span
                  className="absolute -end-1 -top-1 grid min-w-[18px] h-[18px] place-items-center rounded-full px-1 text-[10px] font-black text-white shadow-xs animate-pulse"
                  style={{ backgroundColor: '#B53E5B' }}
                >
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>

            {/* نافذة الإشعارات وقائمتها المنبثقة */}
            <NotificationSheet
              isOpen={notifOpen}
              onClose={() => setNotifOpen(false)}
              isDark={isDark}
              unreadCount={unread}
            />
          </div>

          {/* صورة الحساب (Account Avatar Button) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen((v) => !v)
                setNotifOpen(false)
                setSidebarOpen(false)
              }}
              aria-label="قائمة الحساب والإعدادات"
              title={user ? user.name : 'قائمة الحساب'}
              className="relative grid size-10 place-items-center rounded-lg border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] text-ink dark:text-on-ink p-0.5 transition-[color,background-color,border-color,opacity,transform,box-shadow] hover:brightness-105 active:scale-95 cursor-pointer"
            >
              {user ? (
                user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="size-full rounded-md object-cover"
                  />
                ) : (
                  <span className="text-sm font-black text-emerald-400">{userInitial}</span>
                )
              ) : (
                <UserIcon className="size-5 text-emerald-400" />
              )}
            </button>

            {/* القائمة الشاملة التي تفتح عند الضغط على صورة الحساب */}
            {accountMenuOpen && (
              <>
                <div className="fixed inset-0 z-[var(--z-overlay)]" onClick={() => setAccountMenuOpen(false)} />
                <div
                  role="menu"
                  className={`fade-in absolute end-0 top-12 z-[var(--z-drawer)] w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border p-2 shadow-xl ${
                    isDark
                      ? 'border-[#303832] bg-[#1B201D] text-on-ink shadow-black/90'
                      : 'border-line bg-white text-ink shadow-xl'
                  }`}
                >
                  {/* User Profile Header */}
                  <div className="p-3 border-b border-line dark:border-[#303832] mb-2">
                    {user ? (
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-black truncate">{user.name}</p>
                          <span className="rounded-full bg-lime/20 dark:bg-[#D0FF38]/20 border border-lime/40 dark:border-[#D0FF38]/40 px-2 py-0.5 text-[10px] font-black text-lime-ink dark:text-[#D0FF38]">
                            {user.role === 'admin'
                              ? 'مدير المنصة'
                              : user.role === 'manager'
                              ? 'مسير فريق'
                              : user.role === 'committee'
                              ? 'لجنة تنظيمية'
                              : 'لاعب'}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted dark:text-[#B2B9B3] mt-0.5 truncate">
                          {user.email || user.phone}
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-black">مرحباً بك في أجي نقصرو!</p>
                          <p className="text-[10px] text-muted dark:text-[#B2B9B3]">سجّل دخولك للوصول إلى فريقك</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Menu Options */}
                  <div className="space-y-1 text-xs font-bold">
                    {/* 1. زر لوحة التحكم */}
                    {user && (
                      <Link
                        to={homeForRole(user.role)}
                        onClick={() => setAccountMenuOpen(false)}
                        className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors ${
                          isDark
                            ? 'bg-lime/20 text-[#D0FF38] hover:bg-lime/30'
                            : 'bg-lime/25 text-lime-ink hover:bg-lime/35'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <LayoutDashboard className="size-4" />
                          <span>لوحة التحكم</span>
                        </div>
                        <ChevronLeft className="size-4 opacity-70" />
                      </Link>
                    )}

                    {/* 2. زر الوضع الداكن / النهاري */}
                    <button
                      type="button"
                      onClick={() => {
                        if (handleToggle) handleToggle()
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                        isDark ? 'hover:bg-[#252B27] text-[#B2B9B3]' : 'hover:bg-paper-2 text-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isDark ? (
                          <Sun className="size-4 text-amber-400" />
                        ) : (
                          <Moon className="size-4 text-slate-600" />
                        )}
                        <span>{isDark ? 'الوضع النهاري' : 'الوضع الداكن'}</span>
                      </div>
                      <span className="text-[10px] font-bold text-muted dark:text-[#B2B9B3]">
                        {isDark ? 'مُفعّل' : 'مُعطّل'}
                      </span>
                    </button>

                    {/* 3. خيار تثبيت التطبيق (PWA Install) */}
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false)
                        triggerPwaInstall()
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                        isDark ? 'hover:bg-[#252B27] text-[#B2B9B3]' : 'hover:bg-paper-2 text-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="size-4 text-[#16834A] dark:text-[#D0FF38]" />
                        <span>{isStandalone() ? 'التطبيق مُثبّت بنجاح' : 'ثبّت التطبيق'}</span>
                      </div>
                      <span className="text-[10px] bg-lime/20 dark:bg-[#D0FF38]/20 text-lime-ink dark:text-[#D0FF38] px-1.5 py-0.5 rounded-md font-bold">
                        {isStandalone() ? 'جاهز' : 'PWA'}
                      </span>
                    </button>

                    {/* Guest Options */}
                    {!user && (
                      <div className="pt-2 border-t border-line dark:border-[#303832] space-y-1.5">
                        <Link
                          to="/register-player"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-lime dark:bg-[#D0FF38] text-lime-ink hover:brightness-105 px-3 py-2 font-black transition-[color,background-color,border-color,opacity,transform,box-shadow]"
                        >
                          <div className="flex items-center gap-2.5">
                            <Zap className="size-4" />
                            <span>سجّل كلاعب (فوري)</span>
                          </div>
                          <ChevronLeft className="size-4 opacity-70" aria-hidden="true" />
                        </Link>

                        <Link
                          to="/login"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-2xl bg-ink dark:bg-[#252B27] hover:brightness-110 text-white px-3 py-2 font-bold transition-colors border border-transparent"
                        >
                          <LogIn className="size-4" />
                          <span>تسجيل الدخول</span>
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setAccountMenuOpen(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 transition-colors ${
                            isDark ? 'hover:bg-[#252B27] text-[#B2B9B3]' : 'hover:bg-paper-2 text-muted'
                          }`}
                        >
                          <UserPlus className="size-4" />
                          <span>إنشاء حساب جديد</span>
                        </Link>
                      </div>
                    )}

                    {/* Logout Option */}
                    {user && (
                      <div className="pt-2 border-t border-line dark:border-[#303832]">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[#D93636] dark:text-[#FF6868] hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <LogOut className="size-4" />
                          <span>تسجيل الخروج</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* زر القائمة الجانبية (Hamburger Menu Button) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen((v) => !v)
                setNotifOpen(false)
                setAccountMenuOpen(false)
              }}
              aria-label={sidebarOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              aria-expanded={sidebarOpen}
              className={`relative grid size-10 place-items-center rounded-lg border transition-[color,background-color,border-color,opacity,transform,box-shadow] cursor-pointer ${
                transparent
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/20 backdrop-blur-xs'
                  : isDark
                  ? 'border-[#303832] bg-[#252B27] text-[#B2B9B3] hover:text-on-ink'
                  : 'border-line bg-paper-2 text-ink hover:text-black'
              }`}
            >
              {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* القائمة الجانبية المستجيبة (RTL Slide-in Sidebar) */}
      <SidebarNav
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenNotifications={() => {
          setSidebarOpen(false)
          setNotifOpen(true)
        }}
      />
    </header>
  )
}

