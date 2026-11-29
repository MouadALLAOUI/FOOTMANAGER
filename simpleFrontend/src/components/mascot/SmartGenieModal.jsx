import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X, ChevronLeft, ArrowRight, Calendar, Clock, MapPin, CheckCircle2, AlertCircle, RotateCcw, LogIn } from 'lucide-react'
import GenieMascot from './GenieMascot'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useMascotSettings } from '../../utils/mascotSettings'
import { buildGenieView } from '../../lib/genieGuide'

const POS_KEY = 'aji_genie_pos'
const DEFAULT_POS = { side: 'end', ratio: 0.7 }
const MAX_RATIO = 0.85
const MAX_ACTIONS = 4

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function readPos() {
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null')
    if (saved && (saved.side === 'start' || saved.side === 'end') && typeof saved.ratio === 'number') {
      return { side: saved.side, ratio: clamp(saved.ratio, 0, MAX_RATIO) }
    }
  } catch {
    /* ignore a broken saved value */
  }
  return DEFAULT_POS
}

// The mascot's height is a ratio of the visible screen, so it stays clear of the top bar and the bottom nav.
// The panel opens above the mascot when it sits in the lower half of the screen, and below otherwise.
function anchorStyle(pos, above) {
  const r = pos.ratio
  return above
    ? { bottom: `calc(100dvh - 68px - (100dvh - 140px) * ${r})` }
    : { top: `calc(12px + (100dvh - 140px) * ${r})` }
}

// The panel can use only the space on its side of the mascot, so it never leaves the screen.
function panelMaxHeight(pos, above) {
  const r = pos.ratio
  const room = above ? `calc((100dvh - 140px) * ${r} - 4px)` : `calc(100dvh - 80px - (100dvh - 140px) * ${r})`
  return `min(460px, ${room})`
}

export default function SmartGenieModal() {
  const settings = useMascotSettings()
  const { user } = useAuth()
  const { pathname } = useLocation()

  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(readPos)
  const posRef = useRef(pos)
  const dragRef = useRef(null)
  const rootRef = useRef(null)

  const [contextLoading, setContextLoading] = useState(false)
  const [contextError, setContextError] = useState(false)
  const [contextData, setContextData] = useState(null)

  const [activeAction, setActiveAction] = useState(null)
  const [answerLoading, setAnswerLoading] = useState(false)
  const [answerData, setAnswerData] = useState(null)
  const [answerError, setAnswerError] = useState(null)
  const [sessionExpired, setSessionExpired] = useState(false)

  const currentUserId = user?.id ?? null

  const loadContext = useCallback(async () => {
    setContextLoading(true)
    setContextError(false)
    try {
      const response = await api.get('/genie/context')
      setContextData(response.data)
    } catch {
      setContextError(true)
    } finally {
      setContextLoading(false)
    }
  }, [])

  // Refresh the personal suggestions each time the panel opens, or when the user changes.
  useEffect(() => {
    if (open) loadContext()
  }, [open, currentUserId, loadContext])

  // A new page starts a new conversation.
  useEffect(() => {
    setActiveAction(null)
    setAnswerData(null)
    setAnswerError(null)
    setSessionExpired(false)
  }, [pathname])

  // Close with Escape or a tap outside the panel.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  if (settings.mascot_enabled === false) return null

  const role = !user ? 'visitor' : user.role === 'admin' ? 'committee' : user.role
  const firstName = user?.name?.trim().split(/\s+/)[0] || ''
  const view = buildGenieView(pathname, contextData?.suggestions || [], role)
  const actions = view.actions.slice(0, MAX_ACTIONS)
  const above = pos.ratio > 0.5

  const movePos = (next) => {
    posRef.current = next
    setPos(next)
  }

  // Drag the mascot up or down. It snaps to the nearest side on release.
  const onPointerDown = (e) => {
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e) => {
    const drag = dragRef.current
    if (!drag) return
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
    drag.moved = true
    // In RTL, "end" is the left edge and "start" is the right edge.
    movePos({
      side: e.clientX < window.innerWidth / 2 ? 'end' : 'start',
      ratio: clamp((e.clientY - 12 - 28) / (window.innerHeight - 140), 0, MAX_RATIO),
    })
  }

  const onPointerUp = () => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return
    if (drag.moved) {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(posRef.current))
      } catch {
        /* storage unavailable: the position lasts for this visit */
      }
    } else {
      setOpen((value) => !value)
    }
  }

  const handleSelect = async (action) => {
    setActiveAction(action)
    setAnswerLoading(true)
    setAnswerData(null)
    setAnswerError(null)
    setSessionExpired(false)
    try {
      const response = await api.get(action.endpoint)
      setAnswerData(response.data)
    } catch (err) {
      if (err.response?.status === 401) setSessionExpired(true)
      else setAnswerError('تعذّر جلب البيانات. أعد المحاولة.')
    } finally {
      setAnswerLoading(false)
    }
  }

  const closePanel = () => setOpen(false)
  const backToActions = () => {
    setActiveAction(null)
    setAnswerData(null)
    setAnswerError(null)
    setSessionExpired(false)
  }

  const panel = (
    <section
      role="dialog"
      aria-label="الجني"
      style={{ maxHeight: panelMaxHeight(pos, above) }}
      className={`fade-in flex w-[min(320px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl bg-white text-ink shadow-2xl ring-1 ring-line dark:bg-[#1B201D] dark:text-on-ink dark:ring-[#303832] ${above ? 'mb-3' : 'mt-3'}`}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 px-4 pb-2 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <GenieMascot size={40} border status animated />
          <div className="min-w-0">
            <h3 className="text-sm font-black">الجني</h3>
            <p className="truncate text-[11px] font-semibold text-muted dark:text-[#B2B9B3]">{view.pageTitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closePanel}
          aria-label="إغلاق"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-muted transition-colors hover:bg-paper hover:text-ink dark:text-[#B2B9B3] dark:hover:bg-[#252B27] dark:hover:text-on-ink"
        >
          <X className="size-5" />
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        <div className="rounded-2xl bg-paper px-4 py-3 dark:bg-[#252B27]">
          <p className="text-sm font-black text-ink dark:text-on-ink">
            {firstName ? `أهلاً ${firstName}!` : 'أهلاً بك!'}
          </p>
          <p className="mt-1 text-xs font-semibold leading-relaxed text-muted dark:text-[#B2B9B3]">{view.intro}</p>
        </div>

        {activeAction ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={backToActions}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#16834A] dark:text-[#D0FF38]"
            >
              <ArrowRight className="size-3.5" />
              <span>رجوع</span>
            </button>
            <GenieAnswer
              title={activeAction.title}
              loading={answerLoading}
              sessionExpired={sessionExpired}
              error={answerError}
              data={answerData}
              onRetry={() => handleSelect(activeAction)}
              onNavigate={closePanel}
            />
          </div>
        ) : (
          <div className="space-y-2">
            {contextError && (
              <button
                type="button"
                onClick={loadContext}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <span>تعذّر تحميل اقتراحاتك</span>
                <RotateCcw className="size-3.5" />
              </button>
            )}
            {contextLoading && !contextData && <div className="h-12 animate-pulse rounded-2xl bg-paper dark:bg-[#252B27]" />}
            {actions.map((action) => (
              <ActionRow
                key={action.id || action.to || action.endpoint}
                action={action}
                onSelect={handleSelect}
                onNavigate={closePanel}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )

  return (
    <div
      ref={rootRef}
      dir="rtl"
      style={anchorStyle(pos, above)}
      className={`fixed z-[var(--z-genie)] flex w-max max-w-[calc(100vw-24px)] select-none flex-col ${
        pos.side === 'end' ? 'end-3 items-end' : 'start-3 items-start'
      }`}
    >
      {open && above && panel}

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (dragRef.current = null)}
        aria-label="الجني"
        aria-expanded={open}
        title="اضغط للمساعدة، واسحب لتغيير مكانه"
        className="relative flex size-14 touch-none cursor-grab items-center justify-center overflow-hidden rounded-full bg-white p-0 shadow-xl ring-2 ring-[#16834A]/30 transition-transform hover:scale-105 active:scale-95 dark:bg-[#0F172A]"
      >
        <video
          src="/genie-attente.mp4"
          className="size-full object-cover pointer-events-none"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
        />
      </button>

      {open && !above && panel}
    </div>
  )
}

// One suggestion: a page link, or a button that fetches a short answer.
function ActionRow({ action, onSelect, onNavigate }) {
  const className =
    'flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 text-start text-sm font-bold text-ink transition-colors hover:bg-paper dark:border-[#303832] dark:bg-[#1B201D] dark:text-on-ink dark:hover:bg-[#252B27]'
  const content = (
    <>
      <span className="truncate">{action.title}</span>
      <ChevronLeft className="size-4 shrink-0 text-muted dark:text-[#B2B9B3]" />
    </>
  )

  if (action.to) {
    return (
      <Link to={action.to} onClick={onNavigate} className={className}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" onClick={() => onSelect(action)} className={className}>
      {content}
    </button>
  )
}

// The answer to a suggestion: a match, a standing, a booking, or a short message.
function GenieAnswer({ title, loading, sessionExpired, error, data, onRetry, onNavigate }) {
  const card = 'rounded-2xl border border-line bg-white p-4 dark:border-[#303832] dark:bg-[#1B201D]'
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-black text-ink dark:text-on-ink">{title}</h4>

      {loading && (
        <div className="space-y-2 py-3">
          <div className="h-4 w-3/4 animate-pulse rounded bg-paper dark:bg-[#252B27]" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-paper dark:bg-[#252B27]" />
        </div>
      )}

      {!loading && sessionExpired && (
        <div className={`${card} space-y-3 text-center`}>
          <LogIn className="mx-auto size-6 text-[#16834A] dark:text-[#D0FF38]" />
          <p className="text-sm font-bold text-ink dark:text-on-ink">لعرض هذه المعلومة سجّل الدخول أولاً.</p>
          <Link
            to="/login"
            onClick={onNavigate}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-lime px-5 text-sm font-black text-lime-ink"
          >
            تسجيل الدخول
          </Link>
        </div>
      )}

      {!loading && !sessionExpired && error && (
        <div className={`${card} space-y-3 text-center`}>
          <AlertCircle className="mx-auto size-6 text-rose-500" />
          <p className="text-sm font-semibold text-ink dark:text-on-ink">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-paper px-4 text-sm font-bold text-ink dark:bg-[#252B27] dark:text-on-ink"
          >
            <RotateCcw className="size-4" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {!loading && !sessionExpired && !error && data && !data.has_data && (
        <div className={`${card} space-y-2 text-center`}>
          <p className="text-sm font-bold text-ink dark:text-on-ink">{data.message || 'لا توجد بيانات حالياً.'}</p>
          {data.description && <p className="text-xs text-muted dark:text-[#B2B9B3]">{data.description}</p>}
          {data.cta_link && data.cta_text && (
            <Link to={data.cta_link} onClick={onNavigate} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-[#16834A] dark:text-[#D0FF38]">
              {data.cta_text}
              <ChevronLeft className="size-4" />
            </Link>
          )}
        </div>
      )}

      {!loading && !sessionExpired && !error && data && data.has_data && (
        <div className={`${card} space-y-3`}>
          {data.card?.title && <p className="text-xs font-bold text-muted dark:text-[#B2B9B3]">{data.card.title}</p>}

          {data.card?.home_team && data.card?.away_team && (
            <div className="flex items-center justify-between gap-2 text-sm font-black text-ink dark:text-on-ink">
              <span className="truncate">{data.card.home_team}</span>
              <span className="shrink-0 rounded-lg bg-paper px-2.5 py-1 text-base dark:bg-[#252B27]">
                {data.card.score || 'ضد'}
              </span>
              <span className="truncate">{data.card.away_team}</span>
            </div>
          )}

          {data.card?.rank && (
            <p className="text-sm font-bold text-ink dark:text-on-ink">
              الترتيب الحالي: <span className="text-[#16834A] dark:text-[#D0FF38]">{data.card.rank}</span>
            </p>
          )}
          {data.card?.summary && <p className="text-sm leading-relaxed text-ink dark:text-on-ink">{data.card.summary}</p>}

          <div className="space-y-1.5 text-xs text-muted dark:text-[#B2B9B3]">
            {data.card?.date && (
              <p className="flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                {data.card.date}
                {data.card.time && (
                  <>
                    <Clock className="size-3.5" />
                    {data.card.time}
                  </>
                )}
              </p>
            )}
            {data.card?.stadium && (
              <p className="flex items-center gap-1.5">
                <MapPin className="size-3.5" />
                {data.card.stadium}
              </p>
            )}
            {data.card?.result_summary && (
              <p className="flex items-center gap-1.5 font-bold text-[#16834A] dark:text-[#D0FF38]">
                <CheckCircle2 className="size-3.5" />
                {data.card.result_summary}
              </p>
            )}
          </div>

          {data.cta_link && data.cta_text && (
            <Link
              to={data.cta_link}
              onClick={onNavigate}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-lime text-sm font-black text-lime-ink"
            >
              {data.cta_text}
              <ChevronLeft className="size-4" />
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
