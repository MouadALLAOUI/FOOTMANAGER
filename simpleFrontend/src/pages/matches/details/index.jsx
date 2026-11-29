import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Bell, BellOff, CalendarDays, Loader2, MapPin, Printer, Trophy } from 'lucide-react'
import api from '../../../api/client'
import { useAuth } from '../../../context/AuthContext'

const EVENT_LABELS = {
  goal: 'هدف',
  own_goal: 'هدف في مرماه',
  penalty_goal: 'هدف من ركلة جزاء',
  missed_penalty: 'ركلة جزاء ضائعة',
  assist: 'تمريرة حاسمة',
  foul: 'خطأ',
  yellow_card: 'بطاقة صفراء',
  second_yellow: 'إنذار ثانٍ',
  red_card: 'بطاقة حمراء',
  substitution: 'تبديل',
  injury: 'إصابة',
  timeout: 'وقت مستقطع',
  var: 'مراجعة الفيديو',
  kickoff: 'انطلاق المباراة',
  half_time: 'نهاية الشوط الأول',
  second_half: 'بداية الشوط الثاني',
  match_end: 'نهاية المباراة',
  other: 'حدث',
}

const STATUS_LABELS = { live: 'مباشر', finished: 'انتهت', upcoming: 'لم تبدأ' }

function statusOf(match) {
  if (match.is_live) return 'live'
  if (match.is_finished) return 'finished'
  return 'upcoming'
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('ar-MA', { dateStyle: 'medium', timeStyle: 'short' })
}

// Lets a signed-in user ask to be told when this match starts.
function FollowMatchButton({ matchId }) {
  const { user } = useAuth()
  const [subscribed, setSubscribed] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    api
      .get(`/v1/live/${matchId}/follow`)
      .then((r) => setSubscribed(Boolean(r.data?.data?.subscribed)))
      .catch(() => setSubscribed(false))
  }, [matchId, user])

  if (!user) {
    return (
      <Link
        to="/login"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-paper px-4 text-xs font-black text-ink transition-colors hover:bg-paper-2"
      >
        <Bell className="size-4" aria-hidden="true" />
        سجّل الدخول لتتلقى إشعار بدء المباراة
      </Link>
    )
  }

  const toggle = async () => {
    setBusy(true)
    try {
      const res = subscribed
        ? await api.delete(`/v1/live/${matchId}/follow`)
        : await api.post(`/v1/live/${matchId}/follow`)
      setSubscribed(Boolean(res.data?.data?.subscribed))
    } catch {
      /* keep the previous state; the page stays usable */
    } finally {
      setBusy(false)
    }
  }

  const Icon = subscribed ? BellOff : Bell
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || subscribed === null}
      aria-pressed={Boolean(subscribed)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-black transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
        subscribed ? 'border border-line bg-white text-ink hover:bg-paper' : 'bg-lime text-lime-ink hover:brightness-105'
      }`}
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Icon className="size-4" aria-hidden="true" />}
      <span>{subscribed ? 'إلغاء تنبيه بدء المباراة' : 'أخبرني عند بدء المباراة'}</span>
    </button>
  )
}

function TeamBadge({ team }) {
  const initial = (team?.name || '؟').trim().charAt(0)
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      {team?.logo_url ? (
        <img src={team.logo_url} alt="" loading="lazy" className="size-14 rounded-2xl object-cover sm:size-20" />
      ) : (
        <span className="grid size-14 place-items-center rounded-2xl bg-lime text-xl font-black text-lime-ink sm:size-20 sm:text-2xl">
          {initial}
        </span>
      )}
      <p className="line-clamp-2 max-w-full break-words text-sm font-black text-ink sm:text-base">{team?.name || '—'}</p>
    </div>
  )
}

export default function MatchDetailsPage() {
  const { matchId } = useParams()
  const [state, setState] = useState({ loading: true, match: null, notFound: false })

  useEffect(() => {
    let cancelled = false
    setState({ loading: true, match: null, notFound: false })
    api
      .get(`/v1/live/${matchId}`)
      .then((res) => {
        if (!cancelled) setState({ loading: false, match: res.data?.data ?? res.data, notFound: false })
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, match: null, notFound: err?.response?.status === 404 })
      })
    return () => {
      cancelled = true
    }
  }, [matchId])

  const back = (
    <Link to="/matches" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted hover:text-ink">
      <ArrowRight className="size-4" aria-hidden="true" />
      العودة إلى المباريات
    </Link>
  )

  if (state.loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="flex items-center gap-2 text-sm font-semibold text-muted">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          جارٍ تحميل تفاصيل المباراة…
        </p>
      </main>
    )
  }

  if (state.notFound || !state.match) {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        {back}
        <div className="rounded-3xl border border-line bg-white p-8 text-center">
          <h1 className="text-lg font-black text-ink">المباراة غير موجودة</h1>
          <p className="mt-2 text-sm text-muted">ربما حُذفت المباراة أو أن الرابط غير صحيح.</p>
        </div>
      </main>
    )
  }

  const match = state.match
  const status = statusOf(match)
  const homeId = match.home_team?.id
  const events = [...(match.events || [])].sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
  const venue = match.stadium?.name || match.venue_name
  const dateText = formatDate(match.match_datetime)

  return (
    <main className="print-area mx-auto max-w-3xl space-y-6 px-4 py-6 sm:py-10">
      <div className="no-print flex items-center justify-between gap-3">
        {back}
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-xs font-black text-ink cursor-pointer"
        >
          <Printer className="size-4" />
          طباعة تفاصيل المباراة
        </button>
      </div>

      <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-8">
        {status !== 'finished' && (
          <div className="mb-4 flex justify-end">
            <FollowMatchButton matchId={matchId} />
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-xs font-black ${
              status === 'live' ? 'bg-rose-50 text-rose-700' : status === 'finished' ? 'bg-paper-2 text-lime-ink' : 'bg-lime/25 text-lime-ink'
            }`}
          >
            {status === 'live' && <span className="size-2 rounded-full bg-rose-500" aria-hidden="true" />}
            {STATUS_LABELS[status]}
            {status === 'live' && match.minute != null ? ` · ${match.minute}'` : ''}
          </span>
          {match.competition_name && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted">
              <Trophy className="size-3.5" aria-hidden="true" />
              {match.competition_name}
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <TeamBadge team={match.home_team} />
          <p className="text-center text-3xl font-black tabular-nums text-ink sm:text-5xl" aria-label="النتيجة">
            {match.score?.home ?? 0}
            <span className="mx-2 text-muted">:</span>
            {match.score?.away ?? 0}
          </p>
          <TeamBadge team={match.away_team} />
        </div>

        {(dateText || venue) && (
          <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs font-semibold text-muted">
            {dateText && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {dateText}
              </span>
            )}
            {venue && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden="true" />
                {venue}
              </span>
            )}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-black text-ink">أحداث المباراة</h2>
        {events.length === 0 ? (
          <p className="mt-4 text-sm text-muted">لا توجد أحداث مسجلة بعد.</p>
        ) : (
          <ol className="mt-4 divide-y divide-line">
            {events.map((ev) => {
              const isHome = ev.team_id != null && ev.team_id === homeId
              const teamName = isHome ? match.home_team?.name : match.away_team?.name
              return (
                <li key={ev.id} className="flex items-start gap-3 py-3">
                  <span className="w-12 shrink-0 text-sm font-black tabular-nums text-ink">
                    {ev.minute != null ? `${ev.minute}'` : '—'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink">
                      {EVENT_LABELS[ev.type] || EVENT_LABELS.other}
                      {ev.player_name ? ` · ${ev.player_name}` : ''}
                    </p>
                    <p className="text-xs text-muted">
                      {teamName || ''}
                      {ev.assist_player_name ? ` · تمريرة: ${ev.assist_player_name}` : ''}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </main>
  )
}
