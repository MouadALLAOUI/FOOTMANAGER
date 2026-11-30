import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import TournamentCard from '../tournaments/list/tournamentCard'
import { useSnapCarousel } from '../../hooks/useSnapCarousel'
import { CarouselDots } from '../../components/Carousel'
import { useVisitorCity } from '../../lib/visitorLocation'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

// Featured tournaments: open or ongoing ones only. The whole section is hidden when there are none.
export default function Tournaments() {
  const { t } = useTranslation()
  // Shows the tournaments of the visitor's city when they chose one.
  const city = useVisitorCity()
  const { data } = useApi(
    () =>
      api
        .get('/v1/tournaments', { params: { per_page: 6, ...(city ? { city_id: city.id } : {}) } })
        .then((r) => r.data),
    [city?.id ?? null],
  )

  const tournaments = (data?.data || []).filter(
    (tour) =>
      ['open', 'ongoing', 'in_progress', 'registration_open'].includes(tour.status) ||
      (!['completed', 'cancelled', 'draft'].includes(tour.status) && tour.status),
  )

  const { ref, count, active, goTo } = useSnapCarousel(tournaments)

  if (tournaments.length === 0) return null

  return (
    <section id="tournaments" aria-labelledby="featured-tournaments-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="05"
          title="بطولات مميزة"
          subtitle="استكشف أحدث دوريات كرة القدم المحلية وسجّل فريقك للمنافسة على الألقاب الرسمية."
          action={
            <Link
              to="/tournaments"
              className="group inline-flex items-center gap-2 text-base font-black text-ink underline-offset-4 hover:underline dark:text-on-ink"
            >
              {t('landing.tournaments.all', 'عرض كافة البطولات')}
              <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
            </Link>
          }
        />
      </Reveal>

      <div className="mt-10">
        <div
          ref={ref}
          className="flex snap-x gap-6 overflow-x-auto no-scrollbar scroll-ps-2 pb-4 md:grid md:grid-cols-2 md:gap-7 md:overflow-visible md:pb-0 lg:grid-cols-3"
        >
          {tournaments.map((tour) => (
            <div key={tour.id} className="h-full w-[82%] max-w-[320px] shrink-0 snap-start md:w-auto">
              <TournamentCard tour={tour} view="grid" />
            </div>
          ))}
        </div>

        {count > 1 && (
          <div className="mt-4 flex justify-center md:hidden">
            <CarouselDots count={count} active={active} onSelect={goTo} />
          </div>
        )}
      </div>
    </section>
  )
}
