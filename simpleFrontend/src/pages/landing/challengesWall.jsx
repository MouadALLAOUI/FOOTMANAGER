import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, MapPin, Swords } from 'lucide-react'
import api from '../../api/client'
import TeamLogo from '../../components/profile/TeamLogo'
import FriendlyChallengeModal from '../../components/matches/FriendlyChallengeModal'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

// Registered teams open to a friendly challenge. Swipe on phones, arrows and dots on desktop.
// Shows nothing while loading or when no team is registered.
export default function RegisteredTeamsChallenge() {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [challengeModalOpen, setChallengeModalOpen] = useState(false)

  // Touch swipe refs for mobile
  const touchStartX = useRef(0)
  const touchEndX = useRef(0)

  useEffect(() => {
    let active = true
    api
      .get('/v1/registered-teams', { params: { per_page: 12 } })
      .then((res) => {
        if (!active) return
        setTeams(res.data?.data || [])
      })
      .catch(() => {
        if (active) setTeams([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const total = teams.length
  const currentTeam = teams[currentIndex] || null

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX
  }

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX
  }

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current || total <= 1) return
    const diff = touchStartX.current - touchEndX.current
    const isRtl = document.documentElement.dir === 'rtl'

    if (Math.abs(diff) > 40) {
      const forward = isRtl ? diff < 0 : diff > 0
      if (forward) {
        setCurrentIndex((p) => (p < total - 1 ? p + 1 : 0))
      } else {
        setCurrentIndex((p) => (p > 0 ? p - 1 : total - 1))
      }
    }
    touchStartX.current = 0
    touchEndX.current = 0
  }

  const handleChallengeClick = (team) => {
    if (!team?.manager_online) return
    setSelectedTeam(team)
    setChallengeModalOpen(true)
  }

  if (loading || teams.length === 0) return null

  const Logo = ({ team }) =>
    team.logo_url ? (
      <img src={team.logo_url} alt={team.name} className="size-full object-contain" />
    ) : (
      <TeamLogo team={team} size="lg" />
    )

  return (
    <section aria-labelledby="registered-teams-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="08"
          title="الفرق المسجلة على المنصة"
          subtitle="تحدّ الفرق المعتمدة في مباريات ودية منظمة على ملاعب القرب."
        />
      </Reveal>

      <Reveal delay={100}>
        <article
          className="mt-10 grid gap-px bg-line lg:grid-cols-12"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {currentTeam && (
            <>
              <div className="flex flex-col gap-6 bg-surface p-6 sm:flex-row sm:items-center lg:col-span-8 lg:p-10">
                <div className="flex min-w-0 flex-1 items-center gap-5">
                  {currentTeam.id != null ? (
                    <Link to={`/teams/${currentTeam.id}`} aria-label={currentTeam.name} className="grid size-20 shrink-0 place-items-center bg-band p-2 sm:size-24">
                      <Logo team={currentTeam} />
                    </Link>
                  ) : (
                    <div className="grid size-20 shrink-0 place-items-center bg-band p-2 sm:size-24">
                      <Logo team={currentTeam} />
                    </div>
                  )}
                  <div className="min-w-0">
                    {currentTeam.id != null ? (
                      <Link to={`/teams/${currentTeam.id}`} className="block truncate text-2xl font-black text-ink underline-offset-4 hover:underline dark:text-on-ink lg:text-3xl">
                        {currentTeam.name}
                      </Link>
                    ) : (
                      <h3 className="truncate text-2xl font-black text-ink dark:text-on-ink lg:text-3xl">{currentTeam.name}</h3>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm font-semibold text-muted">
                      <MapPin className="size-4 shrink-0" aria-hidden="true" />
                      <span>{currentTeam.city}</span>
                      {currentTeam.manager?.name && <span>· المسيّر: {currentTeam.manager.name}</span>}
                    </p>
                    <p className="mt-3 inline-flex items-center gap-2 text-sm font-black text-ink dark:text-on-ink">
                      <span className={`size-2.5 ${currentTeam.manager_online ? 'animate-pulse bg-red-600' : 'bg-muted'}`} aria-hidden="true" />
                      {currentTeam.manager_online ? 'مسيّر الفريق متصل الآن' : 'مسيّر الفريق غير متصل'}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-4 gap-px bg-line text-center sm:w-auto">
                  {[
                    { label: 'المباريات', value: currentTeam.matches_played },
                    { label: 'الانتصارات', value: currentTeam.wins },
                    { label: 'الأهداف', value: currentTeam.goals_for ?? 0 },
                    { label: 'اللاعبون', value: currentTeam.member_count },
                  ]
                    .filter((k) => k.value != null && (k.label !== 'اللاعبون' || currentTeam.member_count > 0))
                    .map((k) => (
                      <div key={k.label} className="bg-paper p-3">
                        <dt className="text-xs font-bold text-muted">{k.label}</dt>
                        <dd className="mt-1 text-xl font-black tabular-nums text-ink dark:text-on-ink">{k.value}</dd>
                      </div>
                    ))}
                </dl>
              </div>

              <div className="flex flex-col justify-between gap-6 bg-band p-6 text-on-ink lg:col-span-4 lg:p-10">
                {currentTeam.primary_stadium ? (
                  <p className="text-base leading-relaxed">
                    <span className="block text-sm font-bold text-on-ink/70">ملعب المباراة</span>
                    <span className="mt-1 block text-xl font-black">{currentTeam.primary_stadium.name}</span>
                    <span className="text-sm text-on-ink/70">{currentTeam.primary_stadium.city}</span>
                  </p>
                ) : (
                  <span />
                )}

                {currentTeam.manager_online ? (
                  <button
                    type="button"
                    onClick={() => handleChallengeClick(currentTeam)}
                    className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 bg-lime px-5 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Swords className="size-5" aria-hidden="true" />
                      تحدِّ في مباراة ودية
                    </span>
                    <ChevronLeft className="size-5 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="مسيّر الفريق غير متصل حالياً"
                    className="flex min-h-14 w-full cursor-not-allowed items-center justify-center border-2 border-on-ink/30 px-5 text-sm font-bold text-on-ink/60"
                  >
                    التحدي متاح عند اتصال المسيّر
                  </button>
                )}

                {total > 1 && (
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((p) => (p > 0 ? p - 1 : total - 1))}
                      className="grid size-11 cursor-pointer place-items-center border-2 border-on-ink/40 transition-colors hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
                      aria-label="الفريق السابق"
                    >
                      <ChevronRight className="size-5" aria-hidden="true" />
                    </button>
                    <div className="flex items-center gap-2">
                      {teams.slice(0, 10).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentIndex(idx)}
                          aria-label={`فريق ${idx + 1}`}
                          aria-current={currentIndex === idx}
                          className={`h-2 cursor-pointer transition-colors duration-300 motion-reduce:transition-none ${currentIndex === idx ? 'w-7 bg-lime' : 'w-2 bg-on-ink/40 hover:bg-on-ink/70'}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((p) => (p < total - 1 ? p + 1 : 0))}
                      className="grid size-11 cursor-pointer place-items-center border-2 border-on-ink/40 transition-colors hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
                      aria-label="الفريق التالي"
                    >
                      <ChevronLeft className="size-5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </article>
      </Reveal>

      <FriendlyChallengeModal open={challengeModalOpen} onClose={() => setChallengeModalOpen(false)} targetTeam={selectedTeam} />
    </section>
  )
}
