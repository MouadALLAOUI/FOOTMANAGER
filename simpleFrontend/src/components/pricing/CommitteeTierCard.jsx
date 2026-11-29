import { CheckCircle2, Sparkles } from 'lucide-react'
import UpgradeButton from './UpgradeButton'
import { COMMITTEE_FEATURE_SCOPES } from '../../pages/pricing/committeeTiers'

// A feature line: a limit shows its number, a plain feature shows its name.
const featureText = (feature) => {
  if (feature.type !== 'limit') return feature.name
  if (feature.is_unlimited || feature.value == null) return `${feature.name}: غير محدود`
  return `${feature.name}: ${feature.value}`
}

// One committee package. Its features are the enabled committee features of the plan,
// so the card always matches what the admin granted. The featured package is dark and raised.
export default function CommitteeTierCard({
  tier,
  plan,
  isCurrentPlan,
  isAuthenticated,
  actionLabel,
  comingSoon,
  subscriptionsEnabled,
  onSubscribe,
}) {
  const featured = Boolean(tier.highlight)
  const isFree = !subscriptionsEnabled || (plan ? plan.is_free || Number(plan.price) === 0 : false)
  const price = plan ? new Intl.NumberFormat('ar-MA').format(Number(plan.final_price ?? plan.price)) : null
  const features = (plan?.features || []).filter(
    (feature) => feature.enabled && COMMITTEE_FEATURE_SCOPES.includes(feature.scope),
  )

  const shell = featured
    ? 'bg-slate-950 text-white shadow-[0_28px_60px_rgba(2,6,23,0.35)] ring-2 ring-lime lg:-my-4 lg:scale-[1.03]'
    : 'bg-white text-slate-900 shadow-[0_8px_30px_rgba(17,24,39,0.08)] ring-1 ring-slate-200'
  const muted = featured ? 'text-slate-300' : 'text-slate-500'
  const divider = featured ? 'border-white/10' : 'border-slate-100'
  const check = featured ? 'text-lime' : 'text-green-600'

  return (
    <article className={`relative flex h-full w-full flex-col rounded-[28px] p-7 lg:p-8 ${shell}`}>
      {isCurrentPlan ? (
        <span className="absolute -top-3.5 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-green-500 px-4 py-1.5 text-xs font-bold text-white shadow-sm rtl:translate-x-1/2">
          باقتك الحالية
        </span>
      ) : featured ? (
        <span className="absolute -top-3.5 start-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-lime px-4 py-1.5 text-xs font-black text-lime-ink shadow-sm rtl:translate-x-1/2">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {tier.highlight}
        </span>
      ) : null}

      <h3 className={`text-xl font-black ${featured ? 'text-white' : 'text-slate-900'}`}>{tier.name}</h3>
      <p className={`mt-2 text-sm font-semibold leading-relaxed ${muted}`}>{tier.tagline}</p>

      {plan ? (
        <div className="mt-6 flex flex-wrap items-end gap-2">
          <span className={`text-4xl font-black tracking-tight ${featured ? 'text-white' : 'text-slate-900'}`}>
            {isFree ? 'مجاناً' : price}
            {!isFree && <span className={`ms-1.5 text-lg font-bold ${muted}`}>{plan.currency}</span>}
          </span>
          {!isFree && <span className={`pb-1 text-xs font-semibold ${muted}`}>للبطولة</span>}
        </div>
      ) : (
        <p className={`mt-6 text-2xl font-black ${muted}`}>قريباً</p>
      )}

      <p
        className={`mt-5 rounded-2xl px-4 py-3 text-sm font-bold leading-relaxed ${
          featured ? 'bg-lime/10 text-lime' : 'bg-slate-50 text-slate-700'
        }`}
      >
        {tier.pitch}
      </p>

      <ul className={`mt-6 flex-1 space-y-3.5 border-t pt-6 ${divider}`}>
        {features.map((feature) => (
          <li
            key={feature.key}
            className={`flex items-start gap-3 text-sm font-semibold ${featured ? 'text-slate-100' : 'text-slate-700'}`}
          >
            <CheckCircle2 className={`mt-0.5 size-5 shrink-0 ${check}`} aria-hidden="true" />
            <span>{featureText(feature)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-3 pt-2">
        {!subscriptionsEnabled ? (
          <p className={`rounded-2xl px-4 py-3 text-center text-xs font-bold ${featured ? 'bg-white/10 text-white' : 'bg-slate-50 text-slate-600'}`}>
            الاشتراكات متوقفة حالياً، والمميزات متاحة للجميع.
          </p>
        ) : plan ? (
          <UpgradeButton
            isCurrentPlan={isCurrentPlan}
            isAuthenticated={isAuthenticated}
            actionLabel={actionLabel}
            onSubscribe={() => onSubscribe(plan)}
          />
        ) : null}
        {comingSoon ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-700 ring-1 ring-amber-200">
            {comingSoon}
          </p>
        ) : null}
      </div>
    </article>
  )
}
