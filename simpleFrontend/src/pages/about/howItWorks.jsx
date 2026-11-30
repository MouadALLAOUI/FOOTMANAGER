import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'

export default function AboutHow() {
  const { t } = useTranslation()
  const steps = t('about.how.steps', { returnObjects: true }) || []

  return (
    <section className="bg-paper py-20 lg:py-28">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <header className="max-w-3xl">
            <h2 className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-6xl">{t('about.how.title')}</h2>
            <p className="mt-4 text-base leading-relaxed text-muted lg:text-lg">{t('about.how.subtitle')}</p>
          </header>
        </Reveal>

        <ol className="mt-16 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 110} className="h-full">
              <li className="h-full border-t-[3px] border-ink pt-6 dark:border-lime">
                <span className="block text-7xl font-black leading-none tabular-nums text-ink dark:text-lime">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-6 text-2xl font-black text-ink dark:text-on-ink">{step.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-muted">{step.description}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
