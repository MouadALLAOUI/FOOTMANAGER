import { Link } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { useVisitorCity } from '../../lib/visitorLocation'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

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
    <section aria-labelledby="matches-title" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="01"
          title={city ? `المباريات المفتوحة في ${city.name}` : 'المباريات المفتوحة'}
          subtitle={city ? undefined : 'اختر مدينتك لتظهر المباريات القريبة منك.'}
          action={
            <Link to="/matches" className="inline-flex items-center gap-2 text-base font-black text-ink underline-offset-4 hover:underline dark:text-on-ink">
              كل المباريات
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          }
        />
      </Reveal>

      <ul className="mt-10 grid gap-px bg-line md:grid-cols-2">
        {matches.map((m, i) => {
          const when = m.match_datetime ? new Date(m.match_datetime) : null
          return (
            <Reveal key={m.id} delay={i * 80} className="h-full">
              <li className="h-full">
                <Link
                  to="/matches"
                  className="group flex h-full gap-5 bg-surface p-6 text-ink transition-colors duration-300 hover:bg-lime/20 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none dark:text-on-ink"
                >
                  <span className="flex w-20 shrink-0 flex-col items-center justify-center bg-band text-lime">
                    <span className="text-3xl font-black leading-none tabular-nums">{when ? dayFmt.format(when) : '—'}</span>
                    <span className="mt-1 text-xs font-bold text-on-ink">{when ? monthFmt.format(when) : ''}</span>
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col justify-center gap-3">
                    <span className="truncate text-lg font-black">
                      {m.host_team?.name || 'فريق'}
                      <span className="mx-2 text-sm font-bold text-muted">ضد</span>
                      {m.opponent_team?.name || 'منافس مفتوح'}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-muted">
                      {when && <span className="tabular-nums">{timeFmt.format(when)}</span>}
                      {m.stadium?.name && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-4" aria-hidden="true" />
                          {m.stadium.name}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            </Reveal>
          )
        })}
      </ul>
    </section>
  )
}
