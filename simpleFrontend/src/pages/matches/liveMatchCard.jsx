import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faFutbol, faLandmark, faLocationDot } from '@fortawesome/free-solid-svg-icons'
import { hideBrokenImage } from '../../lib/imageErrors'

function TeamTile() {
  return (
    <div className="grid size-14 place-items-center border-2 border-lime bg-band md:size-16">
      <FontAwesomeIcon icon={faFutbol} className="size-7 text-lime md:size-8" aria-hidden="true" />
    </div>
  )
}

function TeamName({ id, name }) {
  if (id == null) return <span className="max-w-[110px] truncate">{name}</span>
  return (
    <Link to={`/teams/${id}`} className="max-w-[110px] truncate underline-offset-4 hover:underline">
      {name}
    </Link>
  )
}

export default function LiveMatchCard({ match }) {
  const { t } = useTranslation()

  return (
    <article className="group relative h-[250px] w-[min(340px,80vw)] shrink-0 snap-start overflow-hidden rounded-2xl bg-band text-on-ink">
      <img
        src={match.image}
        alt=""
        loading="lazy"
        decoding="async"
        onError={hideBrokenImage}
        className="absolute inset-0 size-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-band via-band/70 to-transparent" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="bg-red-600 px-2.5 py-1 text-xs font-black text-white">{t('matchesPage.live.badge')}</span>
        <span className="text-sm font-black tabular-nums text-on-ink/80">{match.minute}&#39;</span>
      </div>

      <div className="absolute inset-x-0 top-16 flex flex-col items-center px-6 text-center">
        <div className="flex items-center gap-4">
          {match.homeId != null ? (
            <Link to={`/teams/${match.homeId}`} title={match.home} className="focus-visible:outline-2 focus-visible:outline-lime">
              <TeamTile />
            </Link>
          ) : (
            <TeamTile />
          )}
          <span className="h-px w-6 bg-lime" aria-hidden="true" />
          {match.awayId != null ? (
            <Link to={`/teams/${match.awayId}`} title={match.away} className="focus-visible:outline-2 focus-visible:outline-lime">
              <TeamTile />
            </Link>
          ) : (
            <TeamTile />
          )}
        </div>

        <h3 className="mt-3 flex items-center gap-3 text-sm font-black text-on-ink md:text-base">
          <TeamName id={match.homeId} name={match.home} />
          <span className="text-on-ink/50">{t('matchesPage.live.vs')}</span>
          <TeamName id={match.awayId} name={match.away} />
        </h3>

        <p key={match.id} className="score-pop mt-1 text-4xl font-black tabular-nums text-lime">
          {match.homeScore}:{match.awayScore}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div className="flex flex-col gap-1.5 text-xs font-semibold text-on-ink/80">
          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faLocationDot} className="size-3 text-lime" aria-hidden="true" />
            {match.city}
          </span>
          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faLandmark} className="size-3 text-lime" aria-hidden="true" />
            {match.stadium}
          </span>
          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faFutbol} className="size-3 text-lime" aria-hidden="true" />
            {t(`matchesPage.teams.formats.${match.format}`)}
          </span>
        </div>

        <Link
          to={`/matches/details/${match.id}`}
          className="flex h-11 shrink-0 items-center gap-2 bg-lime px-4 text-xs font-black text-lime-ink transition-transform duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <FontAwesomeIcon icon={faEye} className="size-3.5" aria-hidden="true" />
          {t('matchesPage.live.details')}
        </Link>
      </div>
    </article>
  )
}
