import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, MapPin, Sparkles, Trophy, Users } from 'lucide-react'
import { hideBrokenImage } from '../../../lib/imageErrors'
import { coverStyle, formatTournamentDateRange } from './shared'

export default function FeaturedTournaments({ tournaments }) {
  const { t, i18n } = useTranslation()

  if (!tournaments || tournaments.length === 0) {
    return null
  }

  return (
    <section id="featured-tournaments" aria-label={t('public.tournaments.upcoming.title', 'البطولات المميزة والقادمة')}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-black text-[#16834A] dark:text-[#D0FF38]">
            <Sparkles className="size-3.5" />
            <span>{t('public.tournaments.upcoming.eyebrow', 'أبرز المسابقات')}</span>
          </div>
          <h2 className="mt-1 text-xl font-black text-ink dark:text-[#D0FF38] md:text-2xl">
            {t('public.tournaments.upcoming.title', 'البطولات المميزة والقادمة')}
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted dark:text-[#B2B9B3]">
            {t('public.tournaments.upcoming.subtitle', 'بطولات مفتوحة للتسجيل أو جارية حالياً')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('tournaments-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="inline-flex items-center gap-1.5 text-xs font-black text-[#16834A] dark:text-[#D0FF38] transition-colors hover:brightness-110 cursor-pointer"
        >
          {t('public.tournaments.upcoming.viewAll', 'عرض جميع البطولات')}
          <ArrowRight className="size-3.5 rtl:rotate-180" />
        </button>
      </div>

      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 no-scrollbar sm:mx-0 sm:px-0">
        {tournaments.map((tour) => {
          const dates = formatTournamentDateRange(tour.start_date, tour.end_date, i18n.language)
          const isOpen = tour.registration_open || tour.status === 'open_for_registration'
          const isInProgress = tour.status === 'in_progress'

          return (
            <Link
              key={tour.id}
              to={`/tournaments/${tour.slug || tour.id}`}
              className="group flex w-[86%] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] shadow-xs transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:-translate-y-1 sm:w-80"
            >
              <div
                className="relative flex h-24 items-center justify-between overflow-hidden px-4"
                style={tour.cover_url ? undefined : coverStyle(tour)}
              >
                {tour.cover_url && (
                  <img
                    src={tour.cover_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={hideBrokenImage}
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-l from-slate-950/75 via-slate-950/40 to-slate-950/30" />

                <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                  <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-0.5 shadow ring-1 ring-white/30">
                    {tour.logo_url ? (
                      <img
                        src={tour.logo_url}
                        alt=""
                        loading="lazy"
                        onError={hideBrokenImage}
                        className="size-full rounded-lg object-cover"
                      />
                    ) : (
                      <span className="grid size-full place-items-center rounded-lg bg-gradient-to-br from-green-500 to-slate-900 text-white">
                        <Trophy className="size-4" />
                      </span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-black text-white drop-shadow">
                      {tour.name}
                    </span>
                    <span className="text-[10px] font-bold text-white/80">
                      {t(`committee.tournaments.formats.${tour.tournament_format}`, tour.tournament_format)}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 shrink-0">
                  {isOpen ? (
                    <span className="rounded-full bg-lime px-2.5 py-1 text-[10px] font-black text-lime-ink shadow-[0_4px_12px_rgba(22,163,74,0.4)]">
                      {tour.remaining_teams != null
                        ? t('public.tournaments.spotsLeft', { count: tour.remaining_teams })
                        : t('status.open_for_registration', 'التسجيل مفتوح')}
                    </span>
                  ) : isInProgress ? (
                    <span className="rounded-full bg-sky-500 px-2.5 py-1 text-[10px] font-black text-white shadow-[0_4px_12px_rgba(14,165,233,0.4)]">
                      {t('status.in_progress', 'جارية الآن')}
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-black text-white backdrop-blur">
                      {t(`status.${tour.status}`, tour.status)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-bold text-slate-500">
                  {dates && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-slate-400" />
                      {dates}
                    </span>
                  )}
                  {tour.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-slate-400" />
                      {tour.location}
                    </span>
                  )}
                  {tour.teams_count > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-3.5 text-slate-400" />
                      {t('committee.tournaments.teamsCount', { count: tour.teams_count })}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-line dark:border-[#303832] pt-3">
                  <span className="text-[11px] font-bold text-muted dark:text-[#B2B9B3]">
                    {tour.organizer?.name ? `${t('public.tournaments.organizer', 'المنظم')}: ${tour.organizer.name}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-black text-[#16834A] dark:text-[#D0FF38] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform">
                    {t('public.tournaments.viewDetails', 'تفاصيل البطولة')}
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
