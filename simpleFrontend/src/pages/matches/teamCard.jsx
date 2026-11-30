import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarDays, faClock, faHandshake, faMapPin } from '@fortawesome/free-solid-svg-icons'
import { matchDay } from '../../lib/adapters'

export default function TeamCard({ team, onChallenge }) {
  const { t, i18n } = useTranslation()
  const clickable = team.teamId != null

  const header = (
    <>
      <h3 className={`text-2xl font-black text-ink dark:text-on-ink ${clickable ? 'group-hover:underline underline-offset-4' : ''}`}>
        {team.name}
      </h3>
      <p className="mt-1 text-sm font-bold text-muted">{t(`matchesPage.teams.levels.${team.level}`)}</p>
    </>
  )

  return (
    <article className="group flex h-full flex-col bg-paper p-6 text-ink transition-colors duration-300 hover:bg-white lg:p-8 dark:text-on-ink dark:hover:bg-on-ink/5">
      {clickable ? (
        <Link to={`/teams/${team.teamId}`} className="block focus-visible:outline-2 focus-visible:outline-lime">
          {header}
        </Link>
      ) : (
        <div className="block">{header}</div>
      )}

      <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        <div className="flex items-center gap-3">
          <dt className="sr-only">{t('matchesPage.leaderboard.city')}</dt>
          <dd className="flex items-center gap-2.5 font-semibold text-ink dark:text-on-ink">
            <FontAwesomeIcon icon={faMapPin} className="size-4 text-muted" aria-hidden="true" />
            {team.city}
          </dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="sr-only">{t('matchesPage.leaderboard.played')}</dt>
          <dd className="flex items-center gap-2.5 font-semibold text-ink dark:text-on-ink">
            <FontAwesomeIcon icon={faCalendarDays} className="size-4 text-muted" aria-hidden="true" />
            {matchDay(team.day, i18n.language)}
          </dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="sr-only">{t('matchesPage.teams.formats.' + team.format)}</dt>
          <dd className="flex items-center gap-2.5 font-semibold text-ink dark:text-on-ink">
            <FontAwesomeIcon icon={faClock} className="size-4 text-muted" aria-hidden="true" />
            {team.time}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-xs font-bold text-muted">
        {t(`matchesPage.teams.formats.${team.format}`)} · {t('matchesPage.teams.chips.friendly')} · {t('matchesPage.teams.chips.stadium')}
      </p>

      <button
        type="button"
        onClick={() => onChallenge(team)}
        className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-band text-sm font-black text-on-ink transition-colors duration-300 hover:bg-lime hover:text-lime-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime dark:bg-lime dark:text-lime-ink dark:hover:bg-white"
      >
        <FontAwesomeIcon icon={faHandshake} className="size-4" aria-hidden="true" />
        {t('matchesPage.teams.sendRequest')}
      </button>
    </article>
  )
}
