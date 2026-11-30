import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'

export default function AboutMission() {
  const { t } = useTranslation()
  const items = t('about.mission.items', { returnObjects: true }) || []

  return (
    <section className="bg-paper-2 py-20 lg:py-28">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <header className="max-w-3xl">
            <h2 className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-6xl">{t('about.mission.title')}</h2>
            <p className="mt-4 text-base leading-relaxed text-muted lg:text-lg">{t('about.mission.subtitle')}</p>
          </header>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-px bg-line md:grid-cols-3">
          {items.map((item, i) => (
            <Reveal key={item.title} delay={i * 90}>
              <article className="group h-full border-t-[6px] border-transparent bg-paper-2 p-8 transition-colors duration-300 hover:border-lime lg:p-10">
                <span className="text-6xl font-black tabular-nums text-ink dark:text-lime">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-8 text-2xl font-black text-ink dark:text-on-ink">{item.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-muted">{item.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
