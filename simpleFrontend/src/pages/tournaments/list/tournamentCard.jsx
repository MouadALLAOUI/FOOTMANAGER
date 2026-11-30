import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Trophy, Users } from 'lucide-react'
import { hideBrokenImage } from '../../../lib/imageErrors'
import { coverStyle, formatTournamentDateRange } from './shared'

// Status as a flat, high-contrast label. Live tournaments carry a pulsing mark.
export const STATUS_STYLE = {
  open_for_registration: { labelKey: 'status.open_for_registration', fallback: 'التسجيل مفتوح', cls: 'bg-lime text-lime-ink' },
  in_progress: { labelKey: 'status.in_progress', fallback: 'جارية', cls: 'bg-band text-on-ink', live: true },
  registration_closed: { labelKey: 'status.registration_closed', fallback: 'قادمة', cls: 'border-2 border-ink text-ink dark:border-on-ink dark:text-on-ink' },
  completed: { labelKey: 'status.completed', fallback: 'منتهية', cls: 'bg-paper-2 text-muted' },
  cancelled: { labelKey: 'status.cancelled', fallback: 'ملغاة', cls: 'bg-red-600 text-white' },
}

export function StatusPill({ status }) {
  const { t } = useTranslation()
  const s = STATUS_STYLE[status] || STATUS_STYLE.completed
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-black whitespace-nowrap ${s.cls}`}>
      {s.live && <span className="size-2 animate-pulse bg-lime" aria-hidden="true" />}
      {t(s.labelKey, s.fallback)}
    </span>
  )
}

export function TournamentThumb({ tour, className = '' }) {
  const img = tour.cover_url || tour.logo_url
  return (
    <div className={`relative overflow-hidden bg-band ${className}`} style={img ? undefined : coverStyle(tour)}>
      {img ? (
        <img
          src={img}
          alt=""
          loading="lazy"
          decoding="async"
          onError={hideBrokenImage}
          className="size-full object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center text-lime">
          <Trophy className="size-1/3 stroke-[2]" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}

// Directory item. `view` switches between a ticket row (list) and a poster card (grid).
export default function TournamentCard({ tour, view = 'list' }) {
  const { t, i18n } = useTranslation()
  const dates = formatTournamentDateRange(tour.start_date, tour.end_date, i18n.language)
  const href = `/tournaments/${tour.slug || tour.id}`
  const format = t(`committee.tournaments.formats.${tour.tournament_format}`, tour.tournament_format || '')

  const meta = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-muted">
      {tour.teams_count > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden="true" />
          {t('committee.tournaments.teamsCount', { count: tour.teams_count })}
        </span>
      )}
      {tour.location && (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{tour.location}</span>
        </span>
      )}
      {dates && (
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{dates}</span>
        </span>
      )}
    </div>
  )

  if (view === 'grid') {
    return (
      <article className="h-full">
        <Link
          to={href}
          className="group ticket-edge flex h-full flex-col overflow-hidden border border-line bg-surface text-ink transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <div className="relative">
            <TournamentThumb tour={tour} className="aspect-[16/9] w-full" />
            <div className="absolute start-3 top-3">
              <StatusPill status={tour.status} />
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5">
            <div>
              <p className="text-xs font-bold text-muted">{format}</p>
              <h3 className="mt-1 text-xl font-black leading-snug text-ink group-hover:underline underline-offset-4">{tour.name}</h3>
            </div>
            {meta}
            <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
              {tour.registration_open && tour.remaining_teams > 0 ? (
                <span className="text-xs font-black text-ink">{t('public.tournaments.spotsLeft', { count: tour.remaining_teams })}</span>
              ) : (
                <span className="text-xs font-bold text-muted">{tour.organizer?.name || ''}</span>
              )}
              <span className="text-sm font-black text-ink transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 motion-reduce:transition-none">
                {t('public.tournaments.viewDetails', 'تفاصيل البطولة')} →
              </span>
            </div>
          </div>
        </Link>
      </article>
    )
  }

  return (
    <article>
      <Link
        to={href}
        className="group flex items-center gap-4 border-b border-line py-4 text-ink transition-colors duration-300 hover:bg-surface focus-visible:outline-2 focus-visible:outline-lime sm:gap-6 sm:py-5"
      >
        <TournamentThumb tour={tour} className="size-20 shrink-0 sm:size-24" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={tour.status} />
            <span className="text-xs font-bold text-muted">{format}</span>
          </div>
          <h3 className="truncate text-lg font-black text-ink group-hover:underline underline-offset-4 sm:text-2xl">{tour.name}</h3>
          {meta}
        </div>
        <span className="hidden shrink-0 text-sm font-black text-ink sm:block">→</span>
      </Link>
    </article>
  )
}

export function CardSkeleton({ view = 'grid' }) {
  if (view === 'list') {
    return (
      <div className="flex items-center gap-4 border-b border-line py-4 sm:py-5">
        <div className="size-20 shrink-0 animate-pulse bg-paper-2 sm:size-24" />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-2/3 animate-pulse bg-paper-2" />
          <div className="h-3 w-1/2 animate-pulse bg-paper-2" />
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-col border border-line bg-surface">
      <div className="aspect-[16/9] w-full animate-pulse bg-paper-2" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse bg-paper-2" />
        <div className="h-3 w-1/2 animate-pulse bg-paper-2" />
      </div>
    </div>
  )
}
