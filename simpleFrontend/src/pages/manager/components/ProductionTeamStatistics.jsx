import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BarChart3, ArrowLeft, ArrowRight } from 'lucide-react'
import { useCommandCenter } from './CommandCenterContext'
import { Skeleton } from '../../../components/dashboard/ui'

export default function ProductionTeamStatistics() {
  const { t, i18n } = useTranslation()
  const { team, loadingBy } = useCommandCenter()

  const isRtl = i18n.language?.startsWith('ar')
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight

  const isLoading = loadingBy?.team

  const matches = Number(team?.matches_played ?? 0)
  const wins = Number(team?.wins ?? 0)
  const goalsFor = Number(team?.goals_for ?? 0)
  const goalsAgainst = Number(team?.goals_against ?? 0)

  const winRate = matches > 0 ? Math.round((wins / matches) * 100) : 0
  const avgScored = matches > 0 ? (goalsFor / matches).toFixed(1) : '0.0'
  const avgConceded = matches > 0 ? (goalsAgainst / matches).toFixed(1) : '0.0'

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid size-6 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
            <BarChart3 className="size-3.5" />
          </div>
          <h2 className="text-base font-black text-slate-900">
            {isRtl ? 'إحصائيات الفريق' : 'Team Statistics'}
          </h2>
        </div>

        <Link
          to="/dashboard/analytics"
          className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors"
        >
          <span>{isRtl ? 'عرض الكل' : 'View all'}</span>
          <ArrowIcon className="size-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center justify-center p-6 rounded-2xl border border-slate-200/90 bg-white">
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-8 w-12 mb-2" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      ) : (
        /* 4 Stats Columns Card */
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs rtl:md:divide-x-reverse">
          {/* Metric 1: Matches */}
          <div className="flex flex-col items-center justify-center p-3 text-center">
            <span className="text-xs font-bold text-slate-400">
              {isRtl ? 'المباريات' : 'Matches'}
            </span>
            <p className="mt-1 text-3xl font-black text-slate-900">{matches}</p>
            <span className="mt-1 text-[11px] font-bold text-slate-400">
              {matches > 0 ? (isRtl ? 'مباراة مسجلة' : 'Recorded matches') : (isRtl ? 'لا توجد مباريات بعد' : 'No matches yet')}
            </span>
          </div>

          {/* Metric 2: Wins with Radial Progress */}
          <div className="flex flex-col items-center justify-center p-3 text-center">
            <span className="text-xs font-bold text-slate-400">
              {isRtl ? 'الانتصارات' : 'Wins'}
            </span>
            <div className="mt-2 flex items-center gap-3">
              <p className="text-3xl font-black text-slate-900">{wins}</p>

              {/* Circular Progress Gauge */}
              <div className="relative grid size-12 place-items-center">
                <svg aria-hidden="true" className="size-12 -rotate-90">
                  <circle
                    cx="24"
                    cy="24"
                    r="18"
                    className="stroke-slate-100"
                    strokeWidth="4"
                    fill="transparent"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="18"
                    className="stroke-emerald-500"
                    strokeWidth="4"
                    strokeDasharray={113}
                    strokeDashoffset={113 - (113 * winRate) / 100}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <span className="absolute text-[11px] font-black text-emerald-700">
                  {winRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Metric 3: Goals Scored */}
          <div className="flex flex-col items-center justify-center p-3 text-center">
            <span className="text-xs font-bold text-slate-400">
              {isRtl ? 'الأهداف المسجلة' : 'Goals Scored'}
            </span>
            <p className="mt-1 text-3xl font-black text-slate-900">{goalsFor}</p>
            <span className="mt-1 text-[11px] font-semibold text-slate-400">
              {avgScored} {isRtl ? 'في المباراة' : 'per match'}
            </span>
          </div>

          {/* Metric 4: Goals Conceded */}
          <div className="flex flex-col items-center justify-center p-3 text-center">
            <span className="text-xs font-bold text-slate-400">
              {isRtl ? 'الأهداف المستقبلة' : 'Goals Conceded'}
            </span>
            <p className="mt-1 text-3xl font-black text-slate-900">{goalsAgainst}</p>
            <span className="mt-1 text-[11px] font-semibold text-slate-400">
              {avgConceded} {isRtl ? 'في المباراة' : 'per match'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
