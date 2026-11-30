import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'

// Platform features: a dark, numbered grid. Each cell turns lime on hover.
export default function AboutBenefits() {
  const { t } = useTranslation()
  const items = t('about.benefits.items', { returnObjects: true }) || []

  return (
    <section className="bg-band py-20 text-on-ink lg:py-28">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <header className="max-w-3xl">
            <h2 className="text-4xl font-black leading-tight lg:text-6xl">{t('about.benefits.title')}</h2>
            <p className="mt-4 text-base leading-relaxed text-on-ink/75 lg:text-lg">{t('about.benefits.subtitle')}</p>
          </header>
        </Reveal>

        <div className="mt-14 grid gap-px bg-paper/15 md:grid-cols-2">
          {items.map((item, i) => (
            <Reveal key={item.title} delay={i * 90}>
              <article className="group h-full bg-band p-8 transition-colors duration-300 hover:bg-lime hover:text-lime-ink lg:p-12">
                <span className="text-sm font-black tabular-nums opacity-70">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-6 text-3xl font-black">{item.title}</h3>
                <p className="mt-4 text-base leading-relaxed opacity-80">{item.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
