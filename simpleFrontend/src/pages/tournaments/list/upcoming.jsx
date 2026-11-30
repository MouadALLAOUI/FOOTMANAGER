import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react'
import SectionHead from '../../matches/sectionHead'
import { formatTournamentDateRange } from './shared'
import { StatusPill, TournamentThumb } from './tournamentCard'

// Featured tournaments: a horizontal poster strip on phones, a three-up grid on desktop.
export default function FeaturedTournaments({ tournaments }) {
  const { t, i18n } = useTranslation()

  if (!tournaments || tournaments.length === 0) return null

  const viewAll = () => document.getElementById('tournaments-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <section id="featured-tournaments" aria-labelledby="featured-heading">
      <SectionHead
        index="01"
        title={t('public.tournaments.upcoming.title', 'البطولات المميزة والقادمة')}
        subtitle={t('public.tournaments.upcoming.subtitle', 'بطولات مفتوحة للتسجيل أو جارية حالياً')}
        action={
          <button
            type="button"
            onClick={viewAll}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-black text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-lime"
          >
            {t('public.tournaments.upcoming.viewAll', 'عرض جميع البطولات')}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        }
      />

      <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 xl:grid-cols-3">
        {tournaments.map((tour, i) => {
          const dates = formatTournamentDateRange(tour.start_date, tour.end_date, i18n.language)
          const isOpen = tour.registration_open || tour.status === 'open_for_registration'
          return (
            <Link
              key={tour.id}
              to={`/tournaments/${tour.slug || tour.id}`}
              className="group relative flex min-h-[340px] w-[82%] shrink-0 snap-start flex-col justify-between overflow-hidden bg-band text-on-ink transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:w-auto"
            >
              <TournamentThumb tour={tour} className="absolute inset-0 opacity-60 transition-opacity duration-500 group-hover:opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-t from-band via-band/70 to-band/10" aria-hidden="true" />

              <div className="relative flex items-start justify-between gap-3 p-6">
                <span className="text-5xl font-black tabular-nums text-lime">{String(i + 1).padStart(2, '0')}</span>
                <StatusPill status={tour.status} />
              </div>

              <div className="relative space-y-4 p-6">
                <div>
                  <p className="text-xs font-bold text-on-ink/70">
                    {t(`committee.tournaments.formats.${tour.tournament_format}`, tour.tournament_format || '')}
                  </p>
                  <h3 className="mt-1 text-2xl font-black leading-tight">{tour.name}</h3>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-on-ink/85">
                  {tour.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {tour.location}
                    </span>
                  )}
                  {dates && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {dates}
                    </span>
                  )}
                  {tour.teams_count > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-3.5" aria-hidden="true" />
                      {t('committee.tournaments.teamsCount', { count: tour.teams_count })}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-on-ink/20 pt-4">
                  <span className="text-sm font-black text-lime">
                    {isOpen && tour.remaining_teams != null
                      ? t('public.tournaments.spotsLeft', { count: tour.remaining_teams })
                      : t('public.tournaments.viewDetails', 'تفاصيل البطولة')}
                  </span>
                  <ArrowRight className="size-5 text-lime transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
