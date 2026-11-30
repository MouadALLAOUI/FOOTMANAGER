import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import api from '../../api/client'
import { formatPlayerPosition } from '../../lib/adapters'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

// The player the committee picked for the week, with verified stats. Hidden when none is selected.
export default function PlayerOfTheWeek() {
  const [topPlayer, setTopPlayer] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api
      .get('/v1/player-of-the-week')
      .then((res) => {
        if (!active) return
        if (res.data?.data) setTopPlayer(res.data.data)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (!topPlayer || loading) return null

  const profile = topPlayer?.profile || topPlayer || {}
  const playerId = profile.id || topPlayer.id || topPlayer.user_id
  const playerName = profile.user?.name || profile.name || 'لاعب معتمد'
  const teamName = profile.team?.name || 'فريق رياضي'
  const venueOrCity = profile.stadium || profile.city || 'المغرب'
  const position = formatPlayerPosition(profile.position) || 'لاعب وسط'
  const photoUrl = profile.photo_url || profile.avatar_url || '/player-star.png'

  const stats = [
    { label: 'الأهداف', value: profile.goals ?? 0 },
    { label: 'التمريرات الحاسمة', value: profile.assists ?? 0 },
    { label: 'المباريات', value: profile.matches_played ?? 0 },
    {
      label: 'التقييم',
      value: profile.rating
        ? Number(profile.rating).toFixed(1)
        : profile.avg_rating
        ? Number(profile.avg_rating).toFixed(1)
        : '—',
    },
  ]

  const to = playerId ? `/players/${playerId}` : '/matches'

  return (
    <section aria-labelledby="player-of-the-week-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead index="07" title="نجم الأسبوع" subtitle="أفضل أداء بين جميع اللاعبين خلال آخر سبعة أيام." />
      </Reveal>

      <Reveal delay={100}>
        <article className="mt-10 grid gap-px bg-line lg:grid-cols-12">
          <div className="flex items-center gap-6 bg-surface p-6 lg:col-span-7 lg:p-10">
            <img
              src={photoUrl}
              alt={playerName}
              className="size-28 shrink-0 object-cover sm:size-36"
              onError={(e) => {
                e.currentTarget.src = '/player-star.png'
              }}
            />
            <div className="min-w-0">
              <p className="text-sm font-black text-muted">المرتبة الأولى</p>
              <h3 id="player-of-the-week-heading" className="mt-1 truncate text-3xl font-black text-ink dark:text-on-ink lg:text-4xl">
                {playerName}
              </h3>
              <p className="mt-2 text-base font-bold text-ink dark:text-on-ink">
                {position}، <span className="text-muted">{teamName}</span>
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-muted">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{venueOrCity}</span>
              </p>
              <Link
                to={to}
                className="mt-6 inline-flex min-h-12 items-center gap-2 bg-lime px-6 text-sm font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                تتبع إحصائياته
                <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-px bg-line lg:col-span-5">
            {stats.map((s) => (
              <div key={s.label} className="bg-band p-6 text-on-ink lg:p-8">
                <dt className="text-sm font-bold text-on-ink/70">{s.label}</dt>
                <dd className="mt-2 text-4xl font-black tabular-nums lg:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </article>
      </Reveal>
    </section>
  )
}
