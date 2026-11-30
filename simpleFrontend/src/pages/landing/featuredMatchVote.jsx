import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'
import { toast } from '../../components/ui/Toast/toastStore'
import { toastApiError } from '../../lib/errors'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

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

  const voteBtn = (side, team) => {
    const active = data.my_vote === side
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => vote(side)}
        aria-pressed={active}
        className={`min-h-14 cursor-pointer px-4 text-base font-black transition-colors duration-300 disabled:opacity-60 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
          active ? 'bg-lime text-lime-ink' : 'border-2 border-ink text-ink hover:bg-ink hover:text-paper dark:border-on-ink dark:text-on-ink dark:hover:bg-on-ink dark:hover:text-band'
        }`}
      >
        شجّع {team.name}
      </button>
    )
  }

  return (
    <section aria-labelledby="featured-match-title" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead tone="dark" index="02" title="من سيربح؟ صوّت الآن"subtitle={data.scheduled_at ? fmt.format(new Date(data.scheduled_at)) : undefined} />
      </Reveal>

      <Reveal delay={100}>
        <div className="mt-10 grid gap-8 bg-band p-6 text-on-ink lg:grid-cols-12 lg:items-center lg:p-12">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 text-center lg:col-span-7">
            <span className="truncate text-2xl font-black sm:text-4xl">{data.home.name}</span>
            <span className="text-sm font-black text-on-ink/60">ضد</span>
            <span className="truncate text-2xl font-black sm:text-4xl">{data.away.name}</span>
          </div>

          <div className="lg:col-span-5" aria-label="توزيع التشجيع">
            <div className="flex h-3 w-full overflow-hidden bg-on-ink/15">
              <div className="h-full w-full origin-left bg-lime transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `scaleX(${data.home_percent / 100})` }} />
            </div>
            <div className="mt-2 flex justify-between text-sm font-black tabular-nums">
              <span>{data.home_percent}%</span>
              <span>{100 - data.home_percent}%</span>
            </div>
          </div>

          <div className="lg:col-span-12">
            {canVote ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {voteBtn('home', data.home)}
                {voteBtn('away', data.away)}
              </div>
            ) : (
              <p className="text-base font-bold text-on-ink/80">
                <Link to="/login" className="font-black text-lime underline underline-offset-4">
                  سجّل الدخول
                </Link>{' '}
                لتشجيع فريقك. الأصوات تُعرض إجمالياً فقط.
              </p>
            )}
          </div>

          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-bold text-on-ink/75 lg:col-span-12">
            {data.stadium && (
              <div>
                <dt className="inline">الملعب: </dt>
                <dd className="inline text-on-ink">{data.stadium}</dd>
              </div>
            )}
            <div>
              <dt className="inline">إجمالي التشجيع: </dt>
              <dd className="inline tabular-nums text-on-ink">{data.total_votes}</dd>
            </div>
          </dl>
        </div>
      </Reveal>
    </section>
  )
}
