import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SearchX, Trophy } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import useSeo from '../../hooks/useSeo'
import { Button, Empty, Pagination } from '../../components/dashboard/ui'
import { matchesArabicSearch } from '../../lib/searchUtils'
import SectionHead from '../matches/sectionHead'
import Reveal from '../matches/reveal'
import TournamentsHero from './list/hero'
import FeaturedTournaments from './list/upcoming'
import FilterBar from './list/filterBar'
import TournamentCard, { CardSkeleton } from './list/tournamentCard'
import OrganizerSection from './list/organizerSection'
import FinalCta from './list/finalCta'

const STATUSES = ['open_for_registration', 'registration_closed', 'in_progress', 'completed']
const FORMATS = ['groups_knockout', 'groups_only', 'knockout_only', 'league', 'custom']
const STATUS_PRIORITY = { open_for_registration: 0, registration_closed: 1, in_progress: 2, completed: 3 }
const PER_PAGE = 9

const sortTournaments = (list) =>
  [...list].sort(
    (a, b) =>
      (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9) ||
      (a.start_date ? Date.parse(a.start_date) : Infinity) - (b.start_date ? Date.parse(b.start_date) : Infinity),
  )

export default function TournamentsIndex() {
  const { t, i18n } = useTranslation()

  useSeo({
    title: t('public.tournaments.seoTitle', 'دوريات وبطولات كرة القدم للهواة بالمغرب | أجي نقصرو'),
    description: t(
      'public.tournaments.seoDesc',
      'تصفح دوريات وبطولات كرة القدم للهواة في المغرب عبر منصة أجي نقصرو. تابع جداول المباريات، المجموعات، نتائج المباريات والترتيب المباشر أو نظّم بطولتك باحترافية.',
    ),
    canonical: 'https://ajin9essro.com/tournaments',
    keywords:
      'دوريات كرة القدم بالمغرب, بطولة أحياء المغرب, دوري الهواة, تنظيم بطولات كورة, ملاعب المغرب, أجي نقصرو, tournoi football maroc, ajin9essro',
  })

  const { data, loading, error, refetch } = useApi(
    () => api.get('/v1/tournaments', { params: { per_page: 50 } }).then((r) => r.data),
    [],
    { staleTime: 60_000 },
  )

  const tournaments = useMemo(() => sortTournaments(data?.data || []), [data])
  const [filters, setFilters] = useState({ status: 'all', format: 'all', location: 'all' })
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState('grid')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(id)
  }, [searchInput])

  const featuredTournaments = useMemo(() => {
    const now = Date.now()
    const qualifying = tournaments.filter((x) => {
      if (x.status === 'open_for_registration' || x.registration_open) return true
      if (x.status === 'in_progress') return true
      if (x.start_date && Date.parse(x.start_date) >= now) return true
      return false
    })
    return sortTournaments(qualifying).slice(0, 6)
  }, [tournaments])

  const stats = useMemo(
    () =>
      tournaments.length
        ? {
            total: tournaments.length,
            upcoming: tournaments.filter(
              (x) =>
                x.status === 'open_for_registration' ||
                (x.start_date && Date.parse(x.start_date) >= Date.now()),
            ).length,
            open: tournaments.filter((x) => x.registration_open || x.status === 'open_for_registration').length,
          }
        : null,
    [tournaments],
  )

  // Live counts for the status tabs, so the visitor sees how many tournaments sit behind each one.
  const statusCounts = useMemo(
    () => ({
      all: tournaments.length,
      upcoming: tournaments.filter((x) => x.status === 'open_for_registration' || x.status === 'registration_closed').length,
      in_progress: tournaments.filter((x) => x.status === 'in_progress').length,
      completed: tournaments.filter((x) => x.status === 'completed').length,
    }),
    [tournaments],
  )

  const locations = useMemo(
    () =>
      [...new Set(tournaments.map((x) => x.location).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, i18n.language),
      ),
    [tournaments, i18n.language],
  )

  const statusOptions = STATUSES.map((s) => ({ value: s, label: t(`status.${s}`, s) }))
  const formatOptions = FORMATS.map((f) => ({
    value: f,
    label: t(`committee.tournaments.formats.${f}`, f),
  }))
  const locationOptions = locations.map((l) => ({ value: l, label: l }))

  const filtered = useMemo(() => {
    let list = [...tournaments]
    if (search.trim()) {
      list = list.filter((x) => matchesArabicSearch(`${x.name} ${x.location || ''} ${x.description || ''}`, search))
    }
    if (filters.status !== 'all') {
      if (filters.status === 'upcoming') {
        list = list.filter((x) => x.status === 'open_for_registration' || x.status === 'registration_closed')
      } else {
        list = list.filter((x) => x.status === filters.status)
      }
    }
    if (filters.format !== 'all') list = list.filter((x) => x.tournament_format === filters.format)
    if (filters.location !== 'all') list = list.filter((x) => x.location === filters.location)
    return sortTournaments(list)
  }, [tournaments, search, filters])

  const activeCount =
    (filters.status !== 'all' ? 1 : 0) +
    (filters.format !== 'all' ? 1 : 0) +
    (filters.location !== 'all' ? 1 : 0)
  const lastPage = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, lastPage)
  const pageItems = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  const onFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters({ status: 'all', format: 'all', location: 'all' })
    setSearchInput('')
    setSearch('')
    setPage(1)
  }

  const tickerNames = useMemo(() => tournaments.slice(0, 12).map((x) => x.name).filter(Boolean), [tournaments])

  return (
    <>
      <TournamentsHero stats={stats} names={tickerNames} />

      <main id="main-content" className="bg-paper">
        <div className="mx-auto mb-24 w-full max-w-[1400px] space-y-20 px-5 py-16 sm:px-8 lg:space-y-28 lg:py-24">
          {!loading && !error && <FeaturedTournaments tournaments={featuredTournaments} />}

          <section id="tournaments-directory" className="scroll-mt-24" aria-labelledby="directory-heading">
            <Reveal>
              <SectionHead
                index="02"
                title={t('public.tournaments.listTitle', 'دليل البطولات الكامل')}
                subtitle={t('public.tournaments.subtitle', 'تابع البطولات الرسمية والنتائج والترتيبات')}
              />
            </Reveal>

            <div className="mt-8">
              {loading ? (
                <div className={view === 'grid' ? 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3' : ''}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <CardSkeleton key={i} view={view} />
                  ))}
                </div>
              ) : error ? (
                <div className="border border-dashed border-ink/25 p-8 text-center sm:p-12">
                  <Empty
                    icon={SearchX}
                    title={t('public.tournaments.loadError', 'تعذر تحميل البطولات')}
                    description={t('public.tournaments.loadErrorDesc', 'تحقق من اتصالك ثم أعد المحاولة.')}
                    action={
                      <Button variant="primary" onClick={() => refetch()}>
                        {t('common.retry', 'إعادة المحاولة')}
                      </Button>
                    }
                  />
                </div>
              ) : tournaments.length === 0 ? (
                <div className="border border-dashed border-ink/25 p-8 text-center sm:p-12">
                  <Empty
                    icon={Trophy}
                    title={t('public.tournaments.empty', 'لا توجد بطولات منشورة بعد')}
                    description={t('public.tournaments.emptyDesc', 'ستظهر البطولات العامة هنا بمجرد نشرها من اللجان المنظمة.')}
                  />
                </div>
              ) : (
                <>
                  <FilterBar
                    search={searchInput}
                    onSearch={setSearchInput}
                    filters={filters}
                    onFilterChange={onFilterChange}
                    statusOptions={statusOptions}
                    formatOptions={formatOptions}
                    locationOptions={locationOptions}
                    activeCount={activeCount}
                    onReset={resetFilters}
                    statusCounts={statusCounts}
                    view={view}
                    onView={setView}
                  />

                  <p className="mt-8 text-sm font-black text-muted" aria-live="polite">
                    {t('public.tournaments.filters.results', { count: filtered.length })}
                  </p>

                  {filtered.length === 0 ? (
                    <div className="mt-6 border border-dashed border-ink/25 p-8 text-center sm:p-12">
                      <Empty
                        icon={SearchX}
                        title={t('public.tournaments.noResults', 'لا توجد بطولات تطابق بحثك')}
                        description={t('public.tournaments.noResultsDesc', 'جرّب تعديل البحث أو مسح بعض الفلاتر.')}
                        action={
                          <Button variant="outline" onClick={resetFilters}>
                            {t('public.tournaments.filters.reset', 'مسح الفلاتر')}
                          </Button>
                        }
                      />
                    </div>
                  ) : view === 'grid' ? (
                    <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                      {pageItems.map((tour) => (
                        <TournamentCard key={tour.id} tour={tour} view="grid" />
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 border-t-2 border-ink dark:border-on-ink">
                      {pageItems.map((tour) => (
                        <TournamentCard key={tour.id} tour={tour} view="list" />
                      ))}
                    </div>
                  )}

                  {filtered.length > PER_PAGE && (
                    <div className="mt-10">
                      <Pagination
                        bare
                        page={safePage}
                        lastPage={lastPage}
                        total={filtered.length}
                        perPage={PER_PAGE}
                        onChange={setPage}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          <OrganizerSection />
          <FinalCta />
        </div>
      </main>
    </>
  )
}
