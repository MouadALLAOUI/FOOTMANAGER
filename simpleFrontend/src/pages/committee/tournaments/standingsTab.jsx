import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { Empty, Skeleton } from '../../../components/dashboard/ui'
import { Trophy, Grid3X3, Image as ImageIcon } from 'lucide-react'
import { StandingsTable } from '../../tournaments/shared'
import LeagueResultsMatrixExportModal from './export/LeagueResultsMatrixExportModal'

export default function StandingsTab({ tournament, refreshKey }) {
  const { t } = useTranslation()
  const [matrixModalOpen, setMatrixModalOpen] = useState(false)

  const { data, loading } = useApi(
    () => api.get(`/committee/tournaments/${tournament.id}/standings`).then((r) => r.data.data),
    [tournament.id, refreshKey],
  )

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    )
  }

  const nonEmptyGroups = (data?.groups || []).filter((g) => (g.rows || g.teams || []).length > 0)
  if (!nonEmptyGroups.length) {
    return <Empty icon={Trophy} title={t('committee.detail.noStandings')} description={t('committee.detail.noStandingsDesc')} />
  }

  const isLeague = tournament?.tournament_format === 'league'

  return (
    <div className="space-y-4">
      {isLeague && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-[#1B201D] p-4 rounded-2xl border border-line dark:border-[#303832] shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-paper dark:bg-[#252B27] text-ink dark:text-[#D0FF38] border border-line dark:border-[#303832]">
              <Grid3X3 className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-ink dark:text-on-ink">
                مصفوفة نتائج مواجهات الدوري
              </h3>
              <p className="text-xs text-muted dark:text-[#B2B9B3] mt-0.5">
                تصدير ومشاركة صورة شاملة لشبكة نتائج المباريات المباشرة بين كافة الأندية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMatrixModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-lime dark:bg-[#D0FF38] hover:opacity-95 active:scale-95 text-lime-ink text-xs font-black shadow-2xs transition-[color,background-color,border-color,opacity,transform,box-shadow] shrink-0 self-end sm:self-auto cursor-pointer"
          >
            <ImageIcon className="size-4" />
            <span>تصدير صورة المصفوفة</span>
          </button>
        </div>
      )}

      <StandingsTable groups={nonEmptyGroups} />

      {matrixModalOpen && (
        <LeagueResultsMatrixExportModal
          tournament={tournament}
          standingsData={data}
          onClose={() => setMatrixModalOpen(false)}
        />
      )}
    </div>
  )
}
