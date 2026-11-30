import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faArrowLeft,
  faCalendarDays,
  faClock,
  faMapPin,
  faShareNodes,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons'
import { shareOrDownloadMatchCard } from '../../lib/cardExportUtils'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { matchDay, formatTime } from '../../lib/adapters'
import TeamLogo from '../../components/profile/TeamLogo'
import Carousel from '../../components/Carousel'
import Reveal from './reveal'
import SectionHead from './sectionHead'

function ShareButton({ cardRef, title, text, t }) {
  const [sharing, setSharing] = useState(false)

  const handleShare = async () => {
    if (sharing || !cardRef?.current) return
    setSharing(true)
    const shareUrl = window.location.href
    const cleanName = (title || 'tournament-match')
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]/gi, '-')
      .replace(/-+/g, '-')

    try {
      await shareOrDownloadMatchCard({
        cardElement: cardRef.current,
        title: title || 'FootManager',
        text: text ? `${text}\n${shareUrl}` : shareUrl,
        url: shareUrl,
        filename: `${cleanName}.png`,
        targetWidth: 800,
      })
    } finally {
      setSharing(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      disabled={sharing}
      className="no-share-capture inline-flex cursor-pointer items-center justify-center gap-2 bg-lime px-5 py-2.5 text-xs font-black text-lime-ink transition-transform duration-300 active:scale-95 disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
    >
      <FontAwesomeIcon icon={sharing ? faSpinner : faShareNodes} className={`size-3.5 ${sharing ? 'animate-spin' : ''}`} aria-hidden="true" />
      <span>{sharing ? t('landing.liveNext.sharing') : t('landing.liveNext.share')}</span>
    </button>
  )
}

function Side({ id, name, team }) {
  const body = (
    <>
      <div className="grid size-20 place-items-center rounded-full border-2 border-lime bg-paper p-2 transition-transform duration-300">
        <TeamLogo team={team} name={name} className="size-16" rounded="rounded-full" fontSize="text-lg" />
      </div>
      <span className="bidi-plaintext max-w-[130px] truncate text-center text-sm font-black text-on-ink">{name || '—'}</span>
    </>
  )
  if (id == null) return <div className="flex flex-col items-center gap-3 text-center">{body}</div>
  return (
    <Link to={`/teams/${id}`} className="flex flex-col items-center gap-3 text-center focus-visible:outline-2 focus-visible:outline-lime">
      {body}
    </Link>
  )
}

function TournamentMatchCard({ fixture }) {
  const { t, i18n } = useTranslation()
  const cardRef = useRef(null)
  const tournament = fixture.tournament
  const home = fixture.home_team
  const away = fixture.away_team

  return (
    <article
      ref={cardRef}
      className="group relative flex w-[88%] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl bg-on-ink/5 p-6 text-on-ink"
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="bg-lime px-3 py-1 text-xs font-black text-lime-ink">{t('landing.liveNext.upNext')}</span>
          <span className="truncate text-end text-xs font-bold text-on-ink/70 bidi-plaintext">
            {t('landing.liveNext.tournament')}: {tournament?.name || '—'}
          </span>
        </div>

        <div className="my-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-y border-on-ink/15 py-6">
          <Side id={home?.id} name={home?.name} team={home} />
          <span className="text-2xl font-black text-lime">VS</span>
          <Side id={away?.id} name={away?.name} team={away} />
        </div>

        <div className="flex justify-center">
          <ShareButton
            cardRef={cardRef}
            title={`${tournament?.name || 'Match'}: ${home?.name || ''} vs ${away?.name || ''}`}
            text={`${home?.name || ''} vs ${away?.name || ''}`}
            t={t}
          />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-on-ink/80">
          {fixture.scheduled_at && (
            <>
              <span className="flex items-center gap-2">
                <FontAwesomeIcon icon={faCalendarDays} className="size-3.5 text-lime" aria-hidden="true" />
                {matchDay(fixture.scheduled_at, i18n.language)}
              </span>
              <span className="flex items-center gap-2 tabular-nums">
                <FontAwesomeIcon icon={faClock} className="size-3.5 text-lime" aria-hidden="true" />
                {formatTime(fixture.scheduled_at)}
              </span>
            </>
          )}
          {fixture.stadium && (
            <span className="flex min-w-0 items-center gap-2">
              <FontAwesomeIcon icon={faMapPin} className="size-3.5 shrink-0 text-lime" aria-hidden="true" />
              <span className="bidi-plaintext truncate">
                {t('landing.liveNext.venue')}: {fixture.stadium.name}
              </span>
            </span>
          )}
        </div>

        <Link
          to={`/tournaments/${tournament?.slug || tournament?.id || ''}`}
          className="no-share-capture flex items-center justify-center gap-2 py-1.5 text-xs font-black text-lime underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-lime"
        >
          <span>{t('landing.liveNext.viewTournament')}</span>
          <FontAwesomeIcon icon={faArrowLeft} className="size-3 ltr:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

function SkeletonCard() {
  return <div className="h-[380px] w-[88%] max-w-[360px] shrink-0 snap-start animate-pulse bg-on-ink/5" />
}

export default function TournamentMatches() {
  const { t } = useTranslation()
  const { data, loading } = useApi(() => api.get('/v1/live-tournament-matches').then((r) => r.data?.data))

  const upcomingMatches = data?.upcoming || (data?.next ? [data.next] : [])

  return (
    <section id="tournament-matches" className="scroll-mt-24 bg-band py-14 text-on-ink lg:py-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <SectionHead
            tone="dark"
            index="02"
            title={t('matchesPage.tournamentMatches.title')}
            subtitle={t('matchesPage.tournamentMatches.subtitle')}
          />
        </Reveal>

        <Reveal className="mt-12">
          {loading ? (
            <Carousel showDots>
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </Carousel>
          ) : upcomingMatches.length > 0 ? (
            <Carousel showDots>
              {upcomingMatches.map((fixture) => (
                <TournamentMatchCard key={fixture.id} fixture={fixture} />
              ))}
            </Carousel>
          ) : (
            <div className="flex flex-col items-center border border-dashed border-on-ink/25 px-6 py-16 text-center">
              <p className="text-xl font-black">{t('matchesPage.tournamentMatches.emptyTitle')}</p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-on-ink/70">
                {t('matchesPage.tournamentMatches.emptyDescription')}
              </p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  )
}
