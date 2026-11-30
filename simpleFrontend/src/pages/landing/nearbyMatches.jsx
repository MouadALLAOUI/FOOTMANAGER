import { Link } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useVisitorCity } from '../../lib/visitorLocation'

const dayFmt = new Intl.DateTimeFormat('ar-MA', { day: 'numeric' })
const monthFmt = new Intl.DateTimeFormat('ar-MA', { month: 'short' })
const timeFmt = new Intl.DateTimeFormat('ar-MA', { hour: '2-digit', minute: '2-digit' })

// Open friendly-match requests, shown as cards near the top of the homepage.
// Uses the visitor's chosen city when there is one. Renders nothing when there are none.
export default function NearbyMatches() {
  const city = useVisitorCity()
  const { data, loading } = useApi(
    () =>
      api
        .get('/v1/matches', { params: { per_page: 4, ...(city ? { city_id: city.id } : {}) } })
        .then((r) => r.data?.data || []),
    [city?.id ?? null],
  )

  if (loading) return null

  const matches = (data || []).filter((m) => m.status === 'open').slice(0, 4)
  if (matches.length === 0) return null

  return (
    <section aria-labelledby="matches-title" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="matches-title" className="text-xl font-black text-ink dark:text-on-ink sm:text-2xl">
            {city ? `المباريات المفتوحة في ${city.name}` : 'المباريات المفتوحة'}
          </h2>
          {!city && <p className="mt-1 text-sm text-muted dark:text-[#B2B9B3]">اختر مدينتك لتظهر المباريات القريبة منك.</p>}
        </div>
        <Link to="/matches" className="inline-flex items-center gap-1 text-sm font-black text-ink dark:text-on-ink">
          كل المباريات
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {matches.map((m) => {
          const when = m.match_datetime ? new Date(m.match_datetime) : null
          return (
            <li key={m.id}>
              <Link
                to="/matches"
                className="group flex h-full gap-4 rounded-3xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-ink dark:border-[#303832] dark:bg-[#1B201D] dark:hover:border-[#D0FF38]"
              >
                <span className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-lime text-lime-ink">
                  <span className="text-2xl font-black leading-none">{when ? dayFmt.format(when) : '—'}</span>
                  <span className="mt-1 text-xs font-bold">{when ? monthFmt.format(when) : ''}</span>
                </span>

                <span className="flex min-w-0 flex-1 flex-col justify-center gap-2">
                  <span className="truncate text-base font-black text-ink dark:text-on-ink">
                    {m.host_team?.name || 'فريق'}
                    <span className="mx-2 text-muted dark:text-[#B2B9B3]">ضد</span>
                    {m.opponent_team?.name || 'منافس مفتوح'}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-muted dark:text-[#B2B9B3]">
                    {when && <span>{timeFmt.format(when)}</span>}
                    {m.stadium?.name && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {m.stadium.name}
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
