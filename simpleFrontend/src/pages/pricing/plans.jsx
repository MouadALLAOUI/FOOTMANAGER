import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import CommitteeTierCard from '../../components/pricing/CommitteeTierCard'
import SubscriptionStatus from '../../components/pricing/SubscriptionStatus'
import PlanSkeleton from './planSkeleton'
import PlansErrorState from './errorState'
import { COMMITTEE_TIERS, COMMITTEE_PLANS_TITLE, COMMITTEE_PLANS_SUBTITLE } from './committeeTiers'

export default function PricingPlans({
  plans,
  plansLoading,
  plansError,
  plansRefetch,
  subscription,
  subscriptionLoading,
  isAuthenticated,
  subscriptionsEnabled,
}) {
  const { t } = useTranslation()
  const [subscribeIntent, setSubscribeIntent] = useState(null)

  const currentPlanSlug = subscription?.plan?.slug ?? null
  const currentPlanPrice =
    subscription?.plan == null ? null : Number(subscription.plan.final_price ?? subscription.plan.price)

  const plansBySlug = Object.fromEntries(plans.map((plan) => [plan.slug, plan]))

  const handleSubscribe = (plan) => {
    setSubscribeIntent((current) => (current === plan.slug ? null : plan.slug))
  }

  return (
    <section className="bg-[#f6f7fb] px-6 pb-16 pt-16 lg:pb-24 lg:pt-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-black text-slate-900 lg:text-3xl">{COMMITTEE_PLANS_TITLE}</h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
            {COMMITTEE_PLANS_SUBTITLE}
          </p>
        </div>

        {isAuthenticated ? (
          <SubscriptionStatus
            subscription={subscription?.subscription ?? null}
            latest={subscription?.latest_subscription ?? null}
            plan={subscription?.plan ?? null}
            loading={subscriptionLoading}
          />
        ) : null}

        <div className="mt-12">
          {!plansLoading && !plansError && !subscriptionsEnabled ? (
            <p className="mx-auto mb-8 max-w-xl rounded-2xl bg-white px-5 py-4 text-center text-sm font-bold leading-relaxed text-slate-700 ring-1 ring-slate-200">
              كل المميزات متاحة مجاناً حالياً. ستُفعّل الباقات قريباً.
            </p>
          ) : null}
          {plansLoading ? (
            <PlanSkeleton />
          ) : plansError ? (
            <PlansErrorState message={plansError} onRetry={plansRefetch} />
          ) : (
            <div className="grid gap-6 sm:mx-auto sm:max-w-md lg:max-w-none lg:grid-cols-3">
              {COMMITTEE_TIERS.map((tier) => {
                const plan = plansBySlug[tier.slug] ?? null
                const isCurrentPlan = plan !== null && plan.slug === currentPlanSlug
                const planPrice = plan ? Number(plan.final_price ?? plan.price) : null
                const actionLabel =
                  currentPlanPrice === null || planPrice === currentPlanPrice
                    ? t('pricing.page.subscribe')
                    : planPrice > currentPlanPrice
                      ? t('pricing.page.upgrade')
                      : t('pricing.page.downgrade')

                return (
                  <CommitteeTierCard
                    key={tier.slug}
                    tier={tier}
                    plan={plan}
                    isCurrentPlan={isCurrentPlan}
                    isAuthenticated={isAuthenticated}
                    actionLabel={actionLabel}
                    subscriptionsEnabled={subscriptionsEnabled}
                    comingSoon={
                      plan && subscribeIntent === plan.slug
                        ? `${t('pricing.page.comingSoon')} ${t('pricing.page.comingSoonHint')}`
                        : null
                    }
                    onSubscribe={handleSubscribe}
                  />
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
