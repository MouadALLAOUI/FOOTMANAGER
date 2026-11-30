import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowLeft, Banknote, Shield, Users, Zap } from 'lucide-react'
import ImageSlot from '../../components/public/ImageSlot'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

const features = [
  { key: 'fast', icon: Zap },
  { key: 'verified', icon: Shield },
  { key: 'price', icon: Banknote },
  { key: 'community', icon: Users },
]

// Why the platform, and the call for pitch owners. The field photo is a placeholder until the owner's own photo is supplied.
export default function WhyUs() {
  const { t } = useTranslation()

  return (
    <section aria-labelledby="why-us-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead index="09" title={t('landing.why.title')} subtitle={t('landing.why.subtitle')} />
      </Reveal>

      <ul className="mt-10 grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {features.map(({ key, icon: Icon }, i) => (
          <Reveal key={key} delay={i * 80} className="h-full">
            <li className="h-full bg-surface p-6 lg:p-8">
              <Icon className="size-8 text-ink dark:text-lime" aria-hidden="true" />
              <h3 className="mt-6 text-xl font-black text-ink dark:text-on-ink">{t(`landing.why.features.${key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(`landing.why.features.${key}.description`)}</p>
            </li>
          </Reveal>
        ))}
      </ul>

      <Reveal>
        <div className="mt-12 grid gap-10 bg-band p-8 text-on-ink lg:grid-cols-12 lg:items-center lg:p-14">
          <div className="lg:col-span-6">
            <h3 id="why-us-owner" className="text-4xl font-black leading-tight lg:text-5xl">
              {t('landing.why.cta.title1')} <span className="text-lime">{t('landing.why.cta.title2')}</span>
            </h3>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-on-ink/80 lg:text-lg">{t('landing.why.cta.description')}</p>
            <Link
              to="/signup/owner"
              className="mt-8 inline-flex min-h-14 items-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              {t('landing.why.cta.button')}
              <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <ImageSlot className="aspect-[4/3] border-on-ink/30 bg-on-ink/5 text-on-ink/70 lg:col-span-6 dark:bg-on-ink/5" />
        </div>
      </Reveal>
    </section>
  )
}
