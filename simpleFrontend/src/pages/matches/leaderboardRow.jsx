import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCrown, faFutbol, faMapPin, faMedal } from '@fortawesome/free-solid-svg-icons'
import { useProfileModal } from '../../components/profile/ProfileModalContext'
import TeamLogo from '../../components/profile/TeamLogo'

// The top three rows get a flat tint and a rank badge; no gradients.
const podium = {
  1: { badge: 'bg-lime text-lime-ink', row: 'bg-lime/15', medal: faCrown, text: 'text-ink dark:text-lime' },
  2: { badge: 'bg-band text-on-ink', row: 'bg-paper-2', medal: faMedal, text: 'text-ink dark:text-on-ink' },
  3: { badge: 'bg-band/70 text-on-ink', row: 'bg-paper-2/60', medal: faMedal, text: 'text-ink dark:text-on-ink' },
}

const gridClass =
  'grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-4 md:grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1fr)_88px_88px_88px_96px] md:gap-4 md:px-6'

export default function LeaderboardRow({ row }) {
  const { t } = useTranslation()
  const { openTeam } = useProfileModal()
  const top = podium[row.id]
  const clickable = row.team_id != null

  const openThisTeam = () => openTeam({ id: row.team_id, name: row.name, city: row.city, logo_url: row.logo_url })

  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={
        clickable
          ? (e) => {
              if (e.target.closest('a, button')) return
              openThisTeam()
            }
          : undefined
      }
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                openThisTeam()
              }
            }
          : undefined
      }
      className={`${gridClass} border-b border-line transition-colors duration-300 last:border-b-0 ${
        clickable ? 'cursor-pointer' : ''
      } ${top ? top.row : 'hover:bg-paper-2'}`}
    >
      <div className="relative">
        <span className={`grid size-11 place-items-center text-sm font-black tabular-nums ${top ? top.badge : 'bg-paper-2 text-muted'}`}>
          {row.id}
        </span>
        {top && <FontAwesomeIcon icon={top.medal} className={`absolute -top-2 -end-2 size-4 ${top.text}`} aria-hidden="true" />}
      </div>

      <div className="flex min-w-0 items-center gap-3">
        {row.logo_url ? (
          <TeamLogo
            team={{ id: row.team_id, name: row.name, logo_url: row.logo_url }}
            to={clickable ? `/teams/${row.team_id}` : undefined}
            onClick={clickable ? (e) => e.stopPropagation() : undefined}
            className="size-11"
            fontSize="text-base"
          />
        ) : clickable ? (
          <Link
            to={`/teams/${row.team_id}`}
            onClick={(e) => e.stopPropagation()}
            aria-label={row.name}
            className="grid size-11 shrink-0 place-items-center border-2 border-ink text-ink focus-visible:outline-2 focus-visible:outline-lime dark:border-lime dark:text-lime"
          >
            <FontAwesomeIcon icon={faFutbol} className="size-5" aria-hidden="true" />
          </Link>
        ) : (
          <div className="grid size-11 shrink-0 place-items-center border-2 border-ink text-ink dark:border-lime dark:text-lime">
            <FontAwesomeIcon icon={faFutbol} className="size-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-base font-black text-ink dark:text-on-ink">
            {clickable ? (
              <Link
                to={`/teams/${row.team_id}`}
                onClick={(e) => e.stopPropagation()}
                className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-lime"
              >
                {row.name}
              </Link>
            ) : (
              row.name
            )}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted md:hidden">
            <FontAwesomeIcon icon={faMapPin} className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{row.city}</span>
          </p>
        </div>
      </div>

      <span className="hidden items-center gap-2 text-sm font-semibold text-muted md:flex">
        <FontAwesomeIcon icon={faMapPin} className="size-3.5" aria-hidden="true" />
        {row.city}
      </span>

      <span className="hidden text-center text-sm font-semibold tabular-nums text-ink md:block dark:text-on-ink">{row.played}</span>
      <span className="hidden text-center text-sm font-semibold tabular-nums text-ink md:block dark:text-on-ink">{row.wins}</span>
      <span className="hidden text-center text-sm font-semibold tabular-nums text-ink md:block dark:text-on-ink">{row.goals}</span>

      <span className="text-center text-xl font-black tabular-nums text-ink dark:text-lime">{row.points}</span>

      <dl className="col-span-3 mt-3 grid grid-cols-3 gap-2 md:hidden">
        {[
          { key: 'played', value: row.played },
          { key: 'wins', value: row.wins },
          { key: 'goals', value: row.goals },
        ].map(({ key, value }) => (
          <div key={key} className="bg-paper-2 px-3 py-2">
            <dt className="text-xs font-semibold text-muted">{t(`matchesPage.leaderboard.${key}`)}</dt>
            <dd className="text-base font-black tabular-nums text-ink dark:text-on-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
