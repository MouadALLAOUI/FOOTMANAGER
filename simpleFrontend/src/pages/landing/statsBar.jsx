import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Activity, Eye, Landmark, Trophy, Users, UserRound, Zap } from 'lucide-react'
import api from '../../api/client'
import CountUp from '../../components/public/CountUp'
import Reveal from '../matches/reveal'
import useSiteVisits from '../../hooks/useSiteVisits'

const ICONS = { teams: Users, stadiums: Landmark, tournaments: Trophy, matches: Activity, live: Zap, visitors: Eye, players: UserRound }

// Real counters in one joined block: two rows of three on a phone, one row of six on a computer. No sideways scrolling.
export default function StatsBar() {
  const { i18n } = useTranslation()
  const visits = useSiteVisits()
  const [stats, setStats] = useState({ teams: 0, tournaments: 0, stadiums: 0, matches: 0, live: 0, players: 0 })

  useEffect(() => {
    let active = true
    Promise.allSettled([
      api.get('/v1/stats').then((r) => r.data?.data || r.data),
      api.get('/v1/tournaments', { params: { per_page: 1 } }).then((r) => r.data),
    ]).then(([statsRes, toursRes]) => {
      if (!active) return
      const s = statsRes.status === 'fulfilled' ? statsRes.value : {}
      const t = toursRes.status === 'fulfilled' ? toursRes.value : {}
      setStats({
        teams: Number(s.teams ?? s.total_teams) || 0,
        tournaments: Number(s.tournaments ?? s.total_tournaments ?? t.meta?.total) || 0,
        stadiums: Number(s.stadiums ?? s.total_stadiums) || 0,
        matches: Number(s.matches) || 0,
        live: Number(s.live_matches) || 0,
        players: Number(s.tournament_players) || 0,
      })
    })
    return () => {
      active = false
    }
  }, [])

  const items = [
    { key: 'teams', label: 'فريق', value: stats.teams },
    { key: 'stadiums', label: 'ملعب', value: stats.stadiums },
    { key: 'tournaments', label: 'بطولة', value: stats.tournaments },
    { key: 'matches', label: 'مباراة', value: stats.matches },
    { key: 'live', label: 'مباشر الآن', value: stats.live, live: true },
    { key: 'players', label: 'لاعب ببطولة', value: stats.players },
    { key: 'visitors', label: 'زائر', value: visits?.total ?? 0 },
  ].filter((item) => item.value > 0 || item.key === 'visitors')

  if (items.length === 0) return null

  return (
    <section aria-label="إحصائيات المنصة" className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8 sm:py-10">
      <dl className="grid grid-cols-3 gap-px border border-line bg-line shadow-sm lg:[grid-template-columns:repeat(var(--stat-count),minmax(0,1fr))]" style={{ "--stat-count": items.length }}>
        {items.map((item, i) => {
          const Icon = ICONS[item.key]
          return (
            <Reveal key={item.key} delay={i * 90} className="h-full">
              <div className="group flex h-full flex-col items-center justify-center gap-1.5 bg-surface px-2 py-4 text-center transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none sm:py-5">
                <span className="flex items-center gap-1.5">
                  <Icon className="size-4 text-ink transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none dark:text-lime" aria-hidden="true" />
                  {item.live && <span className="size-2 animate-pulse rounded-full bg-red-600" aria-hidden="true" />}
                </span>
                <dt className="text-[11px] font-bold text-muted sm:text-xs">{item.label}</dt>
                <dd className="text-xl font-black leading-none tabular-nums text-ink sm:text-3xl dark:text-on-ink">
                  <CountUp value={item.value} lang={i18n.language} />
                </dd>
              </div>
            </Reveal>
          )
        })}
      </dl>
    </section>
  )
}
