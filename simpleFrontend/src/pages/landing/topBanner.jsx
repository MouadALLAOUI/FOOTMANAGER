import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Phone, Shield, Sparkles, X, UserPlus } from 'lucide-react'
import { useMascotSettings, DEFAULT_MASCOT_SETTINGS } from '../../utils/mascotSettings'

export default function TopBanner({ theme = 'dark' }) {
  const settings = useMascotSettings()
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem('aji_top_banner_dismissed') === '1') {
        setDismissed(true)
      }
    } catch {}
  }, [])

  const handleDismiss = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDismissed(true)
    try {
      sessionStorage.setItem('aji_top_banner_dismissed', '1')
    } catch {}
  }

  // If dismissed or disabled by Admin in MascotBannerManager
  if (dismissed || settings.banner_enabled === false) return null

  const isDark = theme === 'dark' || document.documentElement.classList.contains('dark')
  const bannerText = settings.banner_text || DEFAULT_MASCOT_SETTINGS.banner_text
  const playerBtnText = settings.banner_player_btn || DEFAULT_MASCOT_SETTINGS.banner_player_btn
  const managerBtnText = settings.banner_manager_btn || DEFAULT_MASCOT_SETTINGS.banner_manager_btn

  return (
    <aside
      aria-label="إعلان الملف الدائم"
      className="relative z-[var(--z-sticky)] w-full max-w-full overflow-hidden border-b transition-colors bg-[#101211] text-white border-b border-[#303832]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3 py-2 text-xs font-bold sm:px-6 sm:py-2.5">
        {/* Right side in RTL: Sparkle Badge + Banner Text */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="hidden sm:grid size-6 shrink-0 place-items-center rounded-md bg-lime/20 text-[#D0FF38]">
            <Sparkles className="size-3.5 text-amber-400 animate-pulse" />
          </span>

          <p className="truncate text-[11px] sm:text-xs font-black tracking-tight text-white drop-shadow-xs">
            {bannerText}
          </p>
        </div>

        {/* Center / Action Buttons (Quick Register for Player / Manager) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Quick Register Player (Phone Only) */}
          <Link
            to="/register?role=player"
            className="inline-flex items-center gap-1 rounded-lg bg-lime dark:bg-[#D0FF38] hover:brightness-105 px-2.5 py-1 text-[10px] sm:text-[11px] font-black text-lime-ink shadow-xs transition-[color,background-color,border-color,opacity,transform,box-shadow] active:scale-95"
            title="تسجيل لاعب جديد برقم الهاتف فقط"
          >
            <Phone className="size-3 shrink-0" />
            <span className="truncate">{playerBtnText}</span>
          </Link>

          {/* Quick Register Manager (Manage Team) */}
          <Link
            to="/register?role=manager"
            className="hidden xs:inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-black transition-[color,background-color,border-color,opacity,transform,box-shadow] active:scale-95 border border-[#303832] bg-[#252B27] hover:bg-[#303832] text-white"
            title="تسجيل مسير لإدارة الفريق والمباريات"
          >
            <Shield className="size-3 shrink-0 text-emerald-400" />
            <span className="truncate">{managerBtnText}</span>
          </Link>
        </div>

        {/* Left side in RTL: Close / Dismiss Button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="إغلاق الإعلان"
          className="grid size-6 shrink-0 place-items-center rounded-lg transition-colors cursor-pointer text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </aside>
  )
}
