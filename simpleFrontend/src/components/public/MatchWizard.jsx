import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api from '../../api/client'
import { useStadiums } from '../../api/queries'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../ui/Toast'
import { Modal, Button, inputClass } from '../dashboard/ui'
import { getApiErrorMessage } from '../../lib/errors'
import HoldToConfirm from './HoldToConfirm'

const STEPS = ['المنافس', 'الموعد', 'الملعب', 'تأكيد']

// Formats a Date for <input type="datetime-local">.
const toLocalInput = (d) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Quick choices so most matches need one tap, not a date picker.
function quickTimes(now = new Date()) {
  const at = (base, hour) => {
    const d = new Date(base)
    d.setHours(hour, 0, 0, 0)
    return d
  }
  const tonight = at(now, 20)
  const tomorrow = at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), 18)
  const saturday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((6 - now.getDay() + 7) % 7 || 7))
  return [
    { label: now < tonight ? 'الليلة 20:00' : 'غداً 20:00', value: now < tonight ? tonight : at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), 20) },
    { label: 'غداً 18:00', value: tomorrow },
    { label: 'السبت القادم 16:00', value: at(saturday, 16) },
  ]
}

// A four-step form for a manager to send a friendly-match challenge without learning the screen.
export default function MatchWizard({ open, onClose, teams = [] }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: stadiumsData } = useStadiums({ per_page: 50 }, { enabled: open })
  const stadiums = stadiumsData?.data || []

  const [step, setStep] = useState(0)
  const [opponent, setOpponent] = useState(null)
  const [when, setWhen] = useState('')
  const [stadiumId, setStadiumId] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const presets = useMemo(() => quickTimes(), [open])

  useEffect(() => {
    if (open) {
      setStep(0)
      setOpponent(null)
      setWhen('')
      setStadiumId('')
      setNotes('')
      setError('')
    }
  }, [open])

  const opponentId = (t) => Number(t?.teamId ?? t?.id)
  const chosenStadium = stadiums.find((s) => String(s.id) === String(stadiumId))

  const canNext = [
    Boolean(opponent),
    Boolean(when),
    true,
    true,
  ][step]

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await api.post('/manager/challenges', {
        target_team_id: opponentId(opponent),
        stadium_id: stadiumId || undefined,
        match_datetime: when,
        notes: notes.trim() || undefined,
      })
      toast.success('تم إرسال طلب المباراة. سيصلك رد الفريق المنافس.')
      onClose()
    } catch (e) {
      setError(getApiErrorMessage(e, t, 'تعذر إرسال الطلب. حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  const notManager = user && user.role !== 'manager'

  return (
    <Modal open={open} onClose={onClose} title="أنشئ مباراة ودية" size="lg">
      {!user ? (
        <div className="space-y-4 text-center">
          <p className="text-sm font-bold text-ink dark:text-on-ink">سجّل الدخول بحساب مسيّر الفريق لإرسال طلب مباراة.</p>
          <Link to="/login" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-lime px-5 text-sm font-black text-lime-ink">
            تسجيل الدخول
          </Link>
        </div>
      ) : notManager ? (
        <p className="text-sm font-bold text-ink dark:text-on-ink">إنشاء المباريات الودية متاح لمسيّري الفرق.</p>
      ) : (
        <div className="space-y-5">
          {/* Progress */}
          <ol className="flex items-center gap-2" aria-label="خطوات إنشاء المباراة">
            {STEPS.map((label, i) => (
              <li key={label} className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={`h-1.5 rounded-full ${i <= step ? 'bg-lime' : 'bg-paper dark:bg-[#252B27]'}`} />
                <span className={`truncate text-[11px] font-bold ${i === step ? 'text-ink dark:text-on-ink' : 'text-muted dark:text-[#B2B9B3]'}`}>
                  {i + 1}. {label}
                </span>
              </li>
            ))}
          </ol>

          {step === 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-black text-ink dark:text-on-ink">اختر الفريق الذي تتحدّاه</legend>
              {teams.length === 0 ? (
                <p className="rounded-xl bg-paper p-4 text-sm font-bold text-muted dark:bg-[#252B27] dark:text-[#B2B9B3]">
                  لا توجد فرق متاحة للتحدي الآن.
                </p>
              ) : (
                <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                  {teams.map((t) => {
                    const id = opponentId(t)
                    const selected = opponentId(opponent) === id
                    return (
                      <label
                        key={id}
                        className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${
                          selected ? 'border-lime bg-lime/20 text-ink dark:text-on-ink' : 'border-line text-ink hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]'
                        }`}
                      >
                        <span className="truncate">{t.name}</span>
                        <input type="radio" name="opponent" className="accent-lime" checked={selected} onChange={() => setOpponent(t)} />
                      </label>
                    )
                  })}
                </div>
              )}
            </fieldset>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm font-black text-ink dark:text-on-ink">متى تريد اللعب؟</p>
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setWhen(toLocalInput(p.value))}
                    className="min-h-11 cursor-pointer rounded-xl border border-line px-4 text-sm font-bold text-ink hover:bg-paper dark:border-[#303832] dark:text-on-ink dark:hover:bg-[#252B27]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">أو اختر تاريخاً ووقتاً محدّدين</span>
                <input type="datetime-local" className={inputClass} value={when} onChange={(e) => setWhen(e.target.value)} />
              </label>
            </div>
          )}

          {step === 2 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-black text-ink dark:text-on-ink">اختر الملعب (اختياري)</legend>
              <label className="flex min-h-12 cursor-pointer items-center justify-between rounded-xl border border-line px-4 text-sm font-bold text-ink dark:border-[#303832] dark:text-on-ink">
                <span>لاحقاً، بعد القبول</span>
                <input type="radio" name="stadium" className="accent-lime" checked={stadiumId === ''} onChange={() => setStadiumId('')} />
              </label>
              <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
                {stadiums.map((s) => (
                  <label
                    key={s.id}
                    className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 text-sm font-bold ${
                      String(stadiumId) === String(s.id) ? 'border-lime bg-lime/20 text-ink dark:text-on-ink' : 'border-line text-ink dark:border-[#303832] dark:text-on-ink'
                    }`}
                  >
                    <span className="truncate">
                      {s.name}
                      {s.city ? `، ${s.city}` : ''}
                    </span>
                    <input type="radio" name="stadium" className="accent-lime" checked={String(stadiumId) === String(s.id)} onChange={() => setStadiumId(String(s.id))} />
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <dl className="space-y-2 rounded-2xl border border-line p-4 text-sm dark:border-[#303832]">
                <div className="flex justify-between gap-3">
                  <dt className="font-bold text-muted dark:text-[#B2B9B3]">المنافس</dt>
                  <dd className="font-black text-ink dark:text-on-ink">{opponent?.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="font-bold text-muted dark:text-[#B2B9B3]">الموعد</dt>
                  <dd className="font-black text-ink dark:text-on-ink" dir="ltr">{when.replace('T', ' ')}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="font-bold text-muted dark:text-[#B2B9B3]">الملعب</dt>
                  <dd className="font-black text-ink dark:text-on-ink">{chosenStadium ? chosenStadium.name : 'لاحقاً'}</dd>
                </div>
              </dl>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">ملاحظة للفريق المنافس (اختياري)</span>
                <textarea rows={3} className={`${inputClass} h-auto py-3`} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
            </div>
          )}

          {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button variant="outline" disabled={step === 0 || busy} onClick={() => setStep((s) => s - 1)}>
              السابق
            </Button>
            {step < STEPS.length - 1 ? (
              <Button disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                التالي
              </Button>
            ) : (
              <div className="flex flex-col items-end gap-1">
                <HoldToConfirm
                  label={t('matches.wizard.hold', 'أرسل طلب المباراة')}
                  hint={t('matches.wizard.holdHint', 'اضغط مطولاً للتأكيد')}
                  onConfirm={submit}
                  busy={busy}
                  disabled={!when || !opponent}
                />
                <span className="text-xs font-bold text-muted">{t('matches.wizard.holdHint', 'اضغط مطولاً للتأكيد')}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
