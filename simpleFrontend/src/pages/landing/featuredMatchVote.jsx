import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'
import { toast } from '../../components/ui/Toast/toastStore'
import { toastApiError } from '../../lib/errors'

const fmt = new Intl.DateTimeFormat('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

// The next tournament match, with the fans' support split between the two teams.
// A signed-in fan picks a side; everyone else sees the split. Renders nothing without an upcoming match.
export default function FeaturedMatchVote() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const { data, loading, refetch } = useApi(
    () => api.get('/v1/featured-match').then((r) => r.data?.data ?? null),
    [user?.id ?? null],
  )

  if (loading || !data) return null

  const canVote = Boolean(user) && data.scheduled_at && new Date(data.scheduled_at) > new Date()

  const vote = async (side) => {
    setBusy(true)
    try {
      const res = await api.post(`/v1/matches/${data.match_id}/vote`, { side })
      toast.success(res.data?.message || 'تم تسجيل تشجيعك.')
      refetch()
    } catch (e) {
      toastApiError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="featured-match-title" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-line bg-white p-5 shadow-sm dark:border-[#303832] dark:bg-[#1B201D] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="featured-match-title" className="text-lg font-black text-ink dark:text-on-ink sm:text-xl">
            المباراة القادمة
          </h2>
          {data.scheduled_at && (
            <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">{fmt.format(new Date(data.scheduled_at))}</span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 text-center">
          <span className="truncate text-base font-black text-ink dark:text-on-ink sm:text-lg">{data.home.name}</span>
          <span className="text-xs font-black text-muted dark:text-[#B2B9B3]">ضد</span>
          <span className="truncate text-base font-black text-ink dark:text-on-ink sm:text-lg">{data.away.name}</span>
        </div>

        <div className="mt-5" aria-label="توزيع التشجيع">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-paper dark:bg-[#252B27]">
            <div className="h-full bg-lime transition-[width] duration-500" style={{ width: `${data.home_percent}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs font-black text-ink dark:text-on-ink">
            <span>{data.home_percent}%</span>
            <span>{100 - data.home_percent}%</span>
          </div>
        </div>

        <div className="mt-5">
          {canVote ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => vote('home')}
                className={`min-h-11 cursor-pointer rounded-xl px-3 text-sm font-black transition-colors disabled:opacity-60 ${
                  data.my_vote === 'home' ? 'bg-lime text-lime-ink' : 'border border-line text-ink hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]'
                }`}
              >
                شجّع {data.home.name}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => vote('away')}
                className={`min-h-11 cursor-pointer rounded-xl px-3 text-sm font-black transition-colors disabled:opacity-60 ${
                  data.my_vote === 'away' ? 'bg-lime text-lime-ink' : 'border border-line text-ink hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]'
                }`}
              >
                شجّع {data.away.name}
              </button>
            </div>
          ) : (
            <p className="text-center text-sm font-bold text-muted dark:text-[#B2B9B3]">
              <Link to="/login" className="font-black text-ink underline underline-offset-4 dark:text-on-ink">
                سجّل الدخول
              </Link>{' '}
              لتشجيع فريقك. الأصوات تُعرض إجمالياً فقط.
            </p>
          )}
        </div>

        <dl className="mt-5 grid gap-2 text-xs font-bold text-muted dark:text-[#B2B9B3] sm:grid-cols-2">
          {data.stadium && (
            <div>
              <dt className="inline">الملعب: </dt>
              <dd className="inline text-ink dark:text-on-ink">{data.stadium}</dd>
            </div>
          )}
          <div>
            <dt className="inline">إجمالي التشجيع: </dt>
            <dd className="inline text-ink dark:text-on-ink">{data.total_votes}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
