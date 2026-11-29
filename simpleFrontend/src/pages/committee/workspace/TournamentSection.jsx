import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import PageSkeleton from '../../../components/system/PageSkeleton'

const STORAGE_KEY = 'aji_committee_active_tournament_id'

// Shared frame for the standalone committee pages (teams, matches, media).
// It picks the tournament once for all pages, loads it, and renders the
// existing tab component for that section with the same data it gets inside
// the tournament page, so no feature is rebuilt here.
export default function TournamentSection({ title, subtitle, render }) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(() => {
    try {
      return Number(localStorage.getItem(STORAGE_KEY)) || null
    } catch {
      return null
    }
  })
  const [refresh, setRefresh] = useState(0)

  const { data: list, loading: listLoading } = useApi(
    () => api.get('/committee/tournaments', { params: { per_page: 50 } }).then((r) => r.data),
    [],
  )
  const tournaments = list?.data || []
  const tourId = tournaments.some((t) => t.id === selectedId) ? selectedId : tournaments[0]?.id ?? null

  const { data: tour, loading } = useApi(
    () => (tourId ? api.get(`/committee/tournaments/${tourId}`).then((r) => r.data.data) : Promise.resolve(null)),
    [tourId, refresh],
    { staleTime: 0, keepPrevious: true },
  )

  const pick = (id) => {
    setSelectedId(id)
    try {
      localStorage.setItem(STORAGE_KEY, String(id))
      window.dispatchEvent(new Event('aji_tournament_changed'))
    } catch {
      /* storage unavailable: selection lasts for this visit */
    }
  }

  if (listLoading) return <PageSkeleton />

  if (tournaments.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-4 sm:p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-lime/25 text-lime-ink">
          <Trophy className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-black text-ink dark:text-on-ink">{title}</h1>
        <p className="text-sm font-semibold text-muted dark:text-[#B2B9B3]">
          أنشئ بطولة أولاً ثم ستظهر هنا أدوات إدارتها.
        </p>
        <Link
          to="/committee/tournaments/wizard"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-5 text-sm font-black text-lime-ink"
        >
          إنشاء بطولة
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-ink dark:text-on-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm font-semibold text-muted dark:text-[#B2B9B3]">{subtitle}</p>}
        </div>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-black text-ink dark:text-on-ink sm:w-72">
          البطولة
          <select
            value={tourId ?? ''}
            onChange={(e) => pick(Number(e.target.value))}
            className="h-11 w-full rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] px-3 text-sm font-bold text-ink dark:text-on-ink"
          >
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      {loading && !tour ? (
        <PageSkeleton />
      ) : tour ? (
        render({
          tournament: tour,
          refresh: () => setRefresh((v) => v + 1),
          refreshKey: refresh,
          setActive: (key) => navigate(`/committee/tournaments/${tour.id}?tab=${key}`),
        })
      ) : null}
    </div>
  )
}
