import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Landmark, Trophy, User, Users } from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../lib/errors'
import { useTranslation } from 'react-i18next'
import { ROLE_CONFIG, validateStep } from './config'
import SignupPending from './pending'
import ImagesField from './imagesField'

const ROLE_ICON = { player: User, manager: Users, owner: Landmark, committee: Trophy }

// One sign-up page for every role. Short steps, only that role's fields, then a pending screen.
export default function SignupPage() {
  const { role } = useParams()
  const { t } = useTranslation()
  const config = ROLE_CONFIG[role]

  const [stepIndex, setStepIndex] = useState(0)
  const [values, setValues] = useState({})
  const [images, setImages] = useState([])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const steps = useMemo(() => config?.steps ?? [], [config])

  if (!config) return <Navigate to="/" replace />

  const step = steps[stepIndex]
  const isLast = stepIndex === steps.length - 1
  const Icon = ROLE_ICON[role] || User

  const setField = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  const next = async () => {
    const found = validateStep(step, values)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    if (!isLast) {
      setStepIndex((i) => i + 1)
      return
    }
    setBusy(true)
    try {
      const id = await config.submit(values, { images })
      setResult({ id, name: values.name?.trim(), phone: values.phone?.trim() })
    } catch (e) {
      toast.error(getApiErrorMessage(e, t, 'تعذّر إرسال الطلب، حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return <SignupPending role={role} label={config.label} request={result} />
  }

  return (
    <main className="min-h-[100dvh] bg-paper text-ink dark:text-on-ink" dir="rtl" lang="ar">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-5 pb-20 pt-24 sm:px-8 lg:pt-32">
        <header>
          <span className="inline-flex size-12 items-center justify-center bg-band text-lime">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-4xl font-black leading-tight lg:text-5xl">{config.label}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted dark:text-[#B2B9B3]">{config.intro}</p>
        </header>

        {/* Progress: one bar per step */}
        <ol className="flex gap-2" aria-label={t('signup.progress', 'الخطوات')}>
          {steps.map((s, i) => (
            <li key={s.id} className={`h-1.5 flex-1 ${i <= stepIndex ? 'bg-lime' : 'bg-line'}`} aria-current={i === stepIndex ? 'step' : undefined} />
          ))}
        </ol>

        <section aria-labelledby="step-title" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="step-title" className="text-2xl font-black">{step.title}</h2>
            <span className="text-sm font-bold text-muted">
              {stepIndex + 1} / {steps.length}
            </span>
          </div>

          {step.fields.map((f) => (
            <Field key={f.name} field={f} value={values[f.name] ?? ''} error={errors[f.name]} onChange={(v) => setField(f.name, v)} />
          ))}

          {role === 'owner' && isLast && <ImagesField value={images} onChange={setImages} />}
        </section>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-6 dark:border-[#303832]">
          <button
            type="button"
            onClick={() => (stepIndex === 0 ? history.back() : setStepIndex((i) => i - 1))}
            className="inline-flex h-12 cursor-pointer items-center gap-2 px-4 text-sm font-black text-ink hover:underline focus-visible:outline-2 focus-visible:outline-lime"
          >
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            {stepIndex === 0 ? t('signup.back', 'رجوع') : t('signup.prev', 'السابق')}
          </button>
          <button
            type="button"
            onClick={next}
            disabled={busy}
            className="inline-flex h-14 cursor-pointer items-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            {isLast ? (
              <>
                <Check className="size-5" aria-hidden="true" />
                {busy ? t('signup.sending', 'جارٍ الإرسال...') : t('signup.submit', 'أرسل الطلب')}
              </>
            ) : (
              <>
                {t('signup.next', 'التالي')}
                <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        <p className="text-sm text-muted dark:text-[#B2B9B3]">
          {t('signup.haveAccount', 'لديك حساب؟')}{' '}
          <Link to="/login" className="font-black text-ink underline-offset-4 hover:underline dark:text-on-ink">
            {t('signup.login', 'سجّل الدخول')}
          </Link>
        </p>
      </div>
    </main>
  )
}

function Field({ field, value, error, onChange }) {
  const id = `f-${field.name}`
  const common =
    'h-14 w-full border-b-2 bg-transparent px-1 text-base font-bold text-ink outline-none placeholder:text-muted dark:text-on-ink ' +
    (error ? 'border-red-600' : 'border-ink focus:border-lime dark:border-on-ink')

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-black">
        {field.label}
        {field.required && <span className="ms-1 text-red-600">*</span>}
      </label>

      {field.kind === 'select' ? (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={common} aria-invalid={!!error}>
          <option value="">اختر</option>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          type={field.type || (field.kind === 'number' ? 'number' : 'text')}
          inputMode={field.kind === 'phone' ? 'tel' : field.kind === 'number' ? 'numeric' : undefined}
          autoComplete={field.kind === 'password' ? 'new-password' : field.kind === 'phone' ? 'tel' : 'off'}
          min={field.kind === 'number' ? field.min : undefined}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={common}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
        />
      )}

      {error && (
        <p id={`${id}-err`} className="text-sm font-bold text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
