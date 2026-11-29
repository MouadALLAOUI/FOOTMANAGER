import React from 'react'
import { ArrowDown, ArrowUp, ChevronDown, TriangleAlert } from 'lucide-react'
import { inputClass, selectClass } from '../../../components/dashboard/ui'
import { PUNISHMENTS } from '../../../data/matchConstants'
import PlayerSelector from './PlayerSelector'
import { IconSlot } from '../../../components/ui/MatchIcons'

const GOAL_TYPES = [
  { value: 'regular', labelKey: 'committee.result.goalTypes.regular' },
  { value: 'header', labelKey: 'committee.result.goalTypes.header' },
  { value: 'freeKick', labelKey: 'committee.result.goalTypes.freeKick' },
  { value: 'penalty', labelKey: 'committee.result.goalTypes.penalty' },
  { value: 'ownGoal', labelKey: 'committee.result.goalTypes.ownGoal' },
]

export default function EventForm({ type, form, setField, setForm, homeId, awayId, homeName, awayName, onSelectPlayer, onSelectAssist, t, onSubmit, validation, suspendedIds = [], minMinute = 0, maxMinute = 180, maxAddedTime = 30, half = 'first', isPlayerCorrectionOnly = false, onCancel }) {
  const [fieldMinute, fieldAdded] = [setField('minute'), setField('added_time')]

  const changeTeam = (e) => {
    const raw = e.target.value
    const teamId = raw === '' ? '' : Number(raw)
    setForm((f) => ({ ...f, team_id: teamId, player_id: null, player: '', assist_player_id: null, assist: '' }))
  }

  if (isPlayerCorrectionOnly) {
    const selectedTeamName = Number(form.team_id) === Number(homeId) ? homeName : (Number(form.team_id) === Number(awayId) ? awayName : '')
    return (
      <div className="space-y-4 pb-48">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50 p-3 text-xs font-bold text-amber-900 leading-relaxed">
          {t('committee.result.playerCorrectionNotice', 'تعديل اللاعب المنسوب له هذا الحدث فقط — لا يتم تعديل النتيجة أو التوقيت أو جدول الترتيب.')}
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">
          {selectedTeamName && (
            <span className="rounded-lg bg-white px-2 py-1 font-bold text-slate-800 shadow-2xs ring-1 ring-slate-200">
              {selectedTeamName}
            </span>
          )}
          {form.minute && (
            <span className="rounded-lg bg-white px-2 py-1 font-black tabular-nums text-slate-800 shadow-2xs ring-1 ring-slate-200">
              الدقيقة {form.minute}'
            </span>
          )}
        </div>

        {type === 'substitution' ? (
          <div className="space-y-3">
            <PlayerSelector
              teamId={form.team_id}
              value={form.player_id}
              valueName={form.player}
              onSelect={onSelectPlayer}
              onClear={() => setForm((f) => ({ ...f, player_id: null, player: '' }))}
              label={t('committee.result.playerOut')}
              placeholder={t('committee.result.selectPlayer')}
              t={t}
              suspendedIds={suspendedIds}
            />
            <div className="flex items-center gap-2">
              <ArrowDown className="size-4 shrink-0 text-rose-400" />
              <div className="flex-1 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600">{form.player || t('committee.result.playerOut')}</div>
            </div>
            <PlayerSelector
              teamId={form.team_id}
              value={form.assist_player_id}
              valueName={form.assist}
              onSelect={onSelectAssist}
              onClear={() => setForm((f) => ({ ...f, assist_player_id: null, assist: '' }))}
              label={t('committee.result.playerIn')}
              placeholder={t('committee.result.selectPlayer')}
              t={t}
              suspendedIds={suspendedIds}
            />
            <div className="flex items-center gap-2">
              <ArrowUp className="size-4 shrink-0 text-emerald-500" />
              <div className="flex-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">{form.assist || t('committee.result.playerIn')}</div>
            </div>
          </div>
        ) : type === 'other' ? (
          <p className="text-xs text-slate-500">هذا الحدث ملاحظة عامة ولا يحتوي على لاعبين مرتبطين به.</p>
        ) : (
          <div className="space-y-3">
            <PlayerSelector
              teamId={form.team_id}
              value={form.player_id}
              valueName={form.player}
              onSelect={onSelectPlayer}
              onClear={() => setForm((f) => ({ ...f, player_id: null, player: '' }))}
              label={type === 'goal' ? t('committee.result.scorer') : t('committee.result.player')}
              placeholder={t('committee.result.selectPlayer')}
              t={t}
              autoFocus
              suspendedIds={suspendedIds}
            />
            {type === 'goal' && (
              <>
                <div className="flex items-center gap-2">
                  <input id="mcr-no-assist-corr" type="checkbox" checked={form.noAssist} onChange={(e) => setForm((f) => ({ ...f, noAssist: e.target.checked }))} className="size-4 accent-green-500" />
                  <label htmlFor="mcr-no-assist-corr" className="text-xs font-bold text-slate-600">{t('committee.result.noAssist')}</label>
                </div>
                {!form.noAssist && (
                  <PlayerSelector
                    teamId={form.team_id}
                    value={form.assist_player_id}
                    valueName={form.assist}
                    onSelect={onSelectAssist}
                    onClear={() => setForm((f) => ({ ...f, assist_player_id: null, assist: '' }))}
                    label={t('committee.result.assist')}
                    placeholder={t('committee.result.selectPlayer')}
                    t={t}
                    suspendedIds={suspendedIds}
                  />
                )}
              </>
            )}
          </div>
        )}

        {validation && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-600">
            {t(`committee.result.${validation}`, { min: minMinute, max: maxMinute })}
          </p>
        )}

        <div className="flex items-center gap-2 pt-2">
          <button className="flex-1 rounded-xl bg-lime hover:opacity-90 px-4 py-2.5 text-xs font-black text-lime-ink shadow-xs transition-colors" onClick={onSubmit}>
            {t('committee.result.savePlayerCorrection', 'تعديل اللاعب')}
          </button>
          {onCancel && (
            <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors" onClick={onCancel}>
              {t('common.cancel', 'إلغاء')}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-28">
      {form.missed !== undefined && type === 'penalty_goal' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, missed: false }))}
            className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${!form.missed ? 'border-green-300 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500'}`}
          >
            ✓ {t('committee.result.ev.penaltyGoal')}
          </button>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, missed: true }))}
            className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${form.missed ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-200 text-slate-500'}`}
          >
            {t('committee.result.ev.missedPenalty')}
          </button>
        </div>
      )}

      {type !== 'other' && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.team')}</span>
          <div className="relative">
            <select className={`${selectClass} pe-9`} value={form.team_id ?? ''} onChange={changeTeam}>
              <option value="">{t('committee.result.selectTeam')}</option>
              {homeId && <option value={homeId}>{homeName}</option>}
              {awayId && <option value={awayId}>{awayName}</option>}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>
        </label>
      )}

      {type === 'goal' && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.goalType')}</span>
          <div className="relative">
            <select className={`${selectClass} pe-9`} value={form.goalType ?? 'regular'} onChange={setField('goalType')}>
              {GOAL_TYPES.map((g) => <option key={g.value} value={g.value}>{t(g.labelKey)}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>
        </label>
      )}

      {(type === 'yellow_card' || type === 'second_yellow' || type === 'red_card') && (
        <div>
          <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.cardType')}</span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, cardColor: 'yellow_card' }))}
              className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${form.cardColor === 'yellow_card' ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-500'}`}
            >
              {t('committee.result.yellow')}
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, cardColor: 'second_yellow' }))}
              className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${form.cardColor === 'second_yellow' ? 'border-orange-300 bg-orange-50 text-orange-600' : 'border-slate-200 text-slate-500'}`}
            >
              {t('committee.result.secondYellow')}
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, cardColor: 'red_card' }))}
              className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${form.cardColor === 'red_card' ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-200 text-slate-500'}`}
            >
              {t('committee.result.red')}
            </button>
          </div>
        </div>
      )}

      {type === 'foul' && (
        <div>
          <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.punishment')}</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PUNISHMENTS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, punishment: p.value }))}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition-colors ${form.punishment === p.value ? 'border-green-300 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500'}`}
              >
                <span className="text-sm leading-none"><IconSlot icon={p.icon} /></span>
                {t(p.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'substitution' ? (
        <div className="space-y-3">
          <PlayerSelector
            teamId={form.team_id}
            value={form.player_id}
            valueName={form.player}
            onSelect={onSelectPlayer}
            onClear={() => setForm((f) => ({ ...f, player_id: null, player: '' }))}
            label={t('committee.result.playerOut')}
            placeholder={t('committee.result.selectPlayer')}
            t={t}
            suspendedIds={suspendedIds}
          />
          <div className="flex items-center gap-2">
            <ArrowDown className="size-4 shrink-0 text-rose-400" />
            <div className="flex-1 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600">{form.player || t('committee.result.playerOut')}</div>
          </div>
          <PlayerSelector
            teamId={form.team_id}
            value={form.assist_player_id}
            valueName={form.assist}
            onSelect={onSelectAssist}
            onClear={() => setForm((f) => ({ ...f, assist_player_id: null, assist: '' }))}
            label={t('committee.result.playerIn')}
            placeholder={t('committee.result.selectPlayer')}
            t={t}
            suspendedIds={suspendedIds}
          />
          <div className="flex items-center gap-2">
            <ArrowUp className="size-4 shrink-0 text-emerald-500" />
            <div className="flex-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">{form.assist || t('committee.result.playerIn')}</div>
          </div>
        </div>
      ) : type === 'other' ? (
        <textarea
          value={form.note}
          onChange={setField('note')}
          rows={4}
          placeholder={t('committee.result.notesPlaceholder')}
          className={`${inputClass} h-auto resize-none py-3`}
        />
      ) : (
        <PlayerSelector
          teamId={form.team_id}
          value={form.player_id}
          valueName={form.player}
          onSelect={onSelectPlayer}
          onClear={() => setForm((f) => ({ ...f, player_id: null, player: '' }))}
          label={type === 'goal' ? t('committee.result.scorer') : t('committee.result.player')}
          placeholder={t('committee.result.selectPlayer')}
          t={t}
          autoFocus
          suspendedIds={suspendedIds}
        />
      )}

      {(type === 'goal') && (
        <div className="flex items-center gap-2">
          <input id="mcr-no-assist" type="checkbox" checked={form.noAssist} onChange={(e) => setForm((f) => ({ ...f, noAssist: e.target.checked }))} className="size-4 accent-green-500" />
          <label htmlFor="mcr-no-assist" className="text-xs font-bold text-slate-600">{t('committee.result.noAssist')}</label>
        </div>
      )}

      {(type === 'goal' && !form.noAssist) && (
        <PlayerSelector
          teamId={form.team_id}
          value={form.assist_player_id}
          valueName={form.assist}
          onSelect={onSelectAssist}
          onClear={() => setForm((f) => ({ ...f, assist_player_id: null, assist: '' }))}
          label={t('committee.result.assist')}
          placeholder={t('committee.result.selectPlayer')}
          t={t}
          suspendedIds={suspendedIds}
        />
      )}

      {type !== 'other' && (
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.half')}</span>
            <div className={`${inputClass} flex items-center justify-center rounded-xl text-xs font-black text-slate-700`}>
              {half === 'second' ? t('committee.result.halfSecond') : t('committee.result.halfFirst')}
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.minute')}</span>
            <input type="number" min={minMinute || 0} max={maxMinute} inputMode="numeric" className={inputClass} value={form.minute} onChange={fieldMinute} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">{t('committee.result.addedTime')}</span>
            <input type="number" min="0" max={maxAddedTime} inputMode="numeric" className={inputClass} value={form.added_time} onChange={fieldAdded} />
          </label>
        </div>
      )}

      {(type === 'yellow_card' || type === 'second_yellow' || type === 'red_card' || type === 'foul') && (
        <div className="space-y-1.5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">{type === 'foul' ? t('committee.result.foulReason') : t('committee.result.cardReason')}</span>
            <input value={form.reason} onChange={setField('reason')} className={inputClass} placeholder={type === 'foul' ? t('committee.result.foulReasonPlaceholder', 'مثال: خطأ بسيط، ضربة حرة، لمسة يد...') : ''} />
          </label>
          {type === 'foul' && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[
                { key: 'simple', label: t('public.matchDetail.eventTypes.foulSimple', t('public.matchDetail.events.foulSimple', 'خطأ بسيط')) },
                { key: 'freeKick', label: t('public.matchDetail.eventTypes.foulFreeKick', t('public.matchDetail.events.foulFreeKick', 'ضربة حرة')) },
                { key: 'handball', label: t('public.matchDetail.eventTypes.foulHandball', t('public.matchDetail.events.foulHandball', 'لمسة يد')) },
                { key: 'tackle', label: t('public.matchDetail.eventTypes.foulTackle', t('public.matchDetail.events.foulTackle', 'عرقلة')) },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, reason: p.label }))}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${form.reason === p.label ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {((form.player_id && suspendedIds.includes(form.player_id)) || (form.assist_player_id && suspendedIds.includes(form.assist_player_id))) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
          <span className="text-base"><TriangleAlert className="inline-block size-4 align-text-bottom shrink-0" aria-hidden="true" /></span>
          <div className="flex-1 space-y-1">
            <p className="font-bold">تنبيه إداري: اللاعب المختار مسجل كموقوف في سجل انضباط البطولة.</p>
            <label className="flex items-center gap-2 cursor-pointer pt-1 text-[11px] font-semibold text-amber-950">
              <input
                type="checkbox"
                checked={Boolean(form.force_disciplinary)}
                onChange={(e) => setForm((f) => ({ ...f, force_disciplinary: e.target.checked }))}
                className="size-4 accent-amber-600 rounded"
              />
              <span>تأكيد اعتماد الحدث للاعب بقرار استثنائي من اللجنة المنظمة (تجاوز الإيقاف)</span>
            </label>
          </div>
        </div>
      )}

      {validation && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-600">
          {t(`committee.result.${validation}`, { min: minMinute, max: maxMinute })}
        </p>
      )}

      <button className="w-full rounded-md bg-lime px-4 py-2 font-semibold text-lime-ink" onClick={onSubmit}>
        {t('committee.result.addEventBtn')}
      </button>
    </div>
  )
}
