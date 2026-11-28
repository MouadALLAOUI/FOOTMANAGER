import { useTranslation } from 'react-i18next'
import { ArrowUpRight, CheckCircle2, Crown, Loader2, Lock, Play } from 'lucide-react'
import { Card } from '../../../components/dashboard/ui'
import { useProfileModal } from '../../../components/profile/ProfileModalContext'
import { TeamAvatar } from '../../../pages/tournaments/shared'
import { stageLabel } from '../lib/stages'

const STATE_META = {
  locked: { cls: 'bg-slate-100 text-slate-500', icon: Lock, key: 'committee.detail.roundState.locked' },
  available: { cls: 'bg-green-100 text-green-700', icon: Play, key: 'committee.detail.roundState.available' },
  in_progress: { cls: 'bg-amber-100 text-amber-700', icon: Loader2, key: 'committee.detail.roundState.inProgress' },
  completed: { cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, key: 'committee.detail.roundState.completed' },
}

export default function CommitteeBracket({ rounds, onOpenRoundDraw }) {
  const { t } = useTranslation()
  const { openTeam } = useProfileModal()

  if (!rounds || rounds.length === 0) return null

  const sourceMap = new Map()
  rounds.forEach((round) => {
    ;(round.fixtures || []).forEach((f, i) => sourceMap.set(f.id, { name: stageLabel(t, round.stage, round.name), number: i + 1 }))
  })

  const renderSource = (id) => {
    const src = sourceMap.get(id)
    if (!src) return null
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
        <ArrowUpRight className="size-3" />
        {t('committee.detail.bracketSource', { round: src.name, n: src.number })}
      </span>
    )
  }

  const renderBye = (f) => (
    <div className="flex items-center justify-between gap-2 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <TeamAvatar
          team={f.bye_team}
          className="size-7"
          onClick={f.bye_team?.id != null ? () => openTeam(f.bye_team) : undefined}
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-slate-900">{f.bye_team?.id != null ? <button type="button" onClick={() => openTeam(f.bye_team)} className="max-w-full truncate text-start hover:text-emerald-600 transition-colors cursor-pointer">{f.bye_team.name}</button> : f.bye_team?.name}</p>
          <p className="text-[10px] text-slate-400">{t('committee.detail.knockout6.byeAdvance')}</p>
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
        {t('committee.detail.knockout6.bye')}
      </span>
    </div>
  )

  return (
    <div className="space-y-5">
      {rounds.map((round) => {
        const meta = STATE_META[round.status] || STATE_META.locked
        const StateIcon = meta.icon
        return (
          <Card
            key={round.round_id || round.id}
            title={
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <span className="flex flex-wrap items-center gap-2">
                  {stageLabel(t, round.stage, round.name)}
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${meta.cls}`}>
                    <StateIcon className={`size-3 ${round.status === 'in_progress' ? 'animate-spin' : ''}`} />
                    {t(meta.key)}
                  </span>
                </span>
                {onOpenRoundDraw && (
                  <button
                    type="button"
                    onClick={() => onOpenRoundDraw(round)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#179955]/30 bg-[#179955]/10 px-2.5 py-1 text-[11px] font-bold text-[#179955] dark:text-[#42D889] hover:bg-[#179955]/20 transition cursor-pointer"
                  >
                    برمجة وتوقيت الدور ⚙️
                  </button>
                )}
              </div>
            }
            subtitle={round.stage}
          >
            <div className={`grid gap-3 ${round.fixtures?.length > 1 ? 'sm:grid-cols-2' : ''}`}>
              {(round.fixtures || []).map((f, fIdx) => {
                const stagePrefix =
                  round.stage === 'quarterfinal'
                    ? 'QF'
                    : round.stage === 'semifinal'
                    ? 'SF'
                    : round.stage === 'third_place'
                    ? '3RD'
                    : round.stage === 'final'
                    ? 'FINAL'
                    : 'M'
                const matchTag =
                  stagePrefix === 'FINAL'
                    ? 'النهائي'
                    : stagePrefix === '3RD'
                    ? 'مباراة الترتيب'
                    : `${stagePrefix}${fIdx + 1}`

                if (f.bye_team) {
                  return (
                    <div key={f.id} className="overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50/60">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-3 py-1 text-[10px] font-black text-slate-500">
                        <span>{matchTag}</span>
                      </div>
                      {renderBye(f)}
                    </div>
                  )
                }

                const played = f.status === 'finished'
                const winner = f.winner_team_id
                return (
                  <div key={f.id} className="overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50/60">
                    <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 bg-slate-100/40 dark:bg-slate-800/40 px-3 py-1 text-[10px] font-black text-slate-600 dark:text-slate-300">
                      <span className="rounded bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.2 font-mono">{matchTag}</span>
                      {f.scheduled_at && (
                        <span className="font-mono text-[9px] text-slate-400">
                          {new Date(f.scheduled_at).toLocaleDateString('ar-MA')}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3">
                      <div className={`flex min-w-0 items-center gap-2 ${winner && winner === f.home_team_id ? 'text-slate-900' : 'text-slate-500'}`}>
                        <TeamAvatar
                          team={f.home_team}
                          className="size-7"
                          onClick={f.home_team?.id != null ? () => openTeam(f.home_team) : undefined}
                        />
                        {f.home_team?.id != null ? <button type="button" onClick={() => openTeam(f.home_team)} className="min-w-0 truncate text-start text-xs font-bold hover:text-emerald-600 transition-colors cursor-pointer">{f.home_team.name}</button> : <span className="truncate text-xs font-bold">{f.home_team?.name || t('committee.detail.tbd')}</span>}
                        {winner === f.home_team_id && <Crown className="size-3.5 shrink-0 text-amber-500" />}
                      </div>
                      {played ? (
                        <span className="inline-flex items-center gap-1.5 text-base font-black font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          <span>{f.home_score}</span>
                          <span className="text-slate-400 font-sans">-</span>
                          <span>{f.away_score}</span>
                        </span>
                      ) : (
                        <span className="text-base font-black text-slate-400">vs</span>
                      )}
                      <div className={`flex min-w-0 items-center justify-end gap-2 ${winner && winner === f.away_team_id ? 'text-slate-900' : 'text-slate-500'}`}>
                        {winner === f.away_team_id && <Crown className="size-3.5 shrink-0 text-amber-500" />}
                        {f.away_team?.id != null ? <button type="button" onClick={() => openTeam(f.away_team)} className="min-w-0 truncate text-end text-xs font-bold hover:text-emerald-600 transition-colors cursor-pointer">{f.away_team.name}</button> : <span className="truncate text-xs font-bold">{f.away_team?.name || t('committee.detail.tbd')}</span>}
                        <TeamAvatar
                          team={f.away_team}
                          className="size-7"
                          onClick={f.away_team?.id != null ? () => openTeam(f.away_team) : undefined}
                        />
                      </div>
                    </div>
                    {(f.source_home_fixture_id || f.source_away_fixture_id) && (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 px-4 py-1.5">
                        {renderSource(f.source_home_fixture_id)}
                        {renderSource(f.source_away_fixture_id)}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
