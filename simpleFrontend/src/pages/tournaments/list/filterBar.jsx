import { useTranslation } from 'react-i18next'
import { LayoutGrid, List, RotateCcw, Search, X } from 'lucide-react'
import { selectClass } from '../../../components/dashboard/ui'

// Search, status tabs with live counts, city chips, format and view controls. Works on phone and desktop.
export default function FilterBar({
  search,
  onSearch,
  filters,
  onFilterChange,
  statusOptions,
  formatOptions,
  locationOptions,
  activeCount,
  onReset,
  statusCounts = {},
  view = 'grid',
  onView,
}) {
  const { t } = useTranslation()
  const hasActive = activeCount > 0 || !!search.trim()

  const tabs = [
    { key: 'all', label: t('public.tournaments.filters.all', 'الكل'), count: statusCounts.all },
    { key: 'upcoming', label: t('public.tournaments.filters.upcoming', 'قادمة'), count: statusCounts.upcoming },
    { key: 'in_progress', label: t('public.tournaments.filters.live', 'جارية'), count: statusCounts.in_progress },
    { key: 'completed', label: t('public.tournaments.filters.finished', 'منتهية'), count: statusCounts.completed },
  ]
  const activeTab =
    filters.status === 'open_for_registration' || filters.status === 'registration_closed' ? 'upcoming' : filters.status

  return (
    <div className="space-y-5">
      {/* Search as a ruled field */}
      <label className="relative block">
        <span className="sr-only">{t('public.tournaments.search.placeholder', 'ابحث باسم البطولة أو المدينة…')}</span>
        <Search className="pointer-events-none absolute start-0 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={t('public.tournaments.search.placeholder', 'ابحث باسم البطولة أو المدينة…')}
          className="h-14 w-full border-b-2 border-ink bg-transparent ps-9 text-base font-bold text-ink placeholder:text-muted focus:border-lime focus:outline-none dark:border-on-ink"
        />
      </label>

      {/* Status tabs with counts: a segmented bar that scrolls on phones */}
      <div role="tablist" aria-label={t('public.tournaments.filters.status', 'الحالة')} className="-mx-5 flex gap-px overflow-x-auto bg-line px-5 no-scrollbar sm:mx-0 sm:px-0">
        {tabs.map((tab) => {
          const selected = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onFilterChange('status', tab.key === 'upcoming' ? 'upcoming' : tab.key)}
              className={`flex min-w-[6.5rem] flex-1 cursor-pointer flex-col items-start gap-1 px-4 py-3 text-start transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none ${
                selected ? 'bg-band text-on-ink' : 'bg-paper text-ink hover:bg-paper-2'
              }`}
            >
              <span className="text-sm font-black">{tab.label}</span>
              {tab.count != null && <span className="text-2xl font-black tabular-nums leading-none">{tab.count}</span>}
            </button>
          )
        })}
      </div>

      {/* City chips */}
      {locationOptions.length > 0 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t('public.tournaments.filters.location', 'المدينة')}>
          {[{ value: 'all', label: t('public.tournaments.filters.allCities', 'كل المدن') }, ...locationOptions].map((c) => {
            const selected = filters.location === c.value
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onFilterChange('location', c.value)}
                className={`shrink-0 cursor-pointer border px-4 py-2 text-sm font-black transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-lime motion-reduce:transition-none ${
                  selected ? 'border-lime bg-lime text-lime-ink' : 'border-line bg-surface text-ink hover:border-ink'
                }`}
              >
                {c.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Format, reset and view toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[11rem] flex-1 sm:flex-none">
          <span className="sr-only">{t('public.tournaments.filters.format', 'نظام البطولة')}</span>
          <select value={filters.format} onChange={(e) => onFilterChange('format', e.target.value)} className={`${selectClass} h-11 w-full text-sm`}>
            <option value="all">{t('public.tournaments.filters.allFormats', 'كل الأنظمة')}</option>
            {formatOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        {hasActive && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-11 cursor-pointer items-center gap-2 border border-ink px-4 text-sm font-black text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-lime dark:border-on-ink dark:hover:bg-on-ink dark:hover:text-band"
          >
            {activeCount > 0 ? <RotateCcw className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
            {t('public.tournaments.filters.reset', 'مسح الفلاتر')}
          </button>
        )}

        <div className="ms-auto inline-flex border border-ink dark:border-on-ink" role="group" aria-label={t('public.tournaments.filters.view', 'طريقة العرض')}>
          {[
            { key: 'grid', icon: LayoutGrid, label: t('public.tournaments.filters.gridView', 'شبكة') },
            { key: 'list', icon: List, label: t('public.tournaments.filters.listView', 'قائمة') },
          ].map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => onView?.(key)}
              className={`inline-flex h-11 cursor-pointer items-center gap-2 px-4 text-sm font-black transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none ${
                view === key ? 'bg-band text-on-ink' : 'text-ink hover:bg-paper-2'
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
