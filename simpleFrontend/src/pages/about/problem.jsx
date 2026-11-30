import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'

export default function AboutProblem() {
  const { t } = useTranslation()
  const items = t('about.problem.items', { returnObjects: true }) || []

  return (
    <section className="bg-white py-14 lg:py-14">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <h2 className="text-4xl font-black leading-tight text-ink dark:text-on-ink lg:text-4xl">{t('about.problem.title')}</h2>
          <p className="mt-4 text-base leading-relaxed text-muted lg:text-lg">{t('about.problem.subtitle')}</p>
        </Reveal>

        <ul className="border-t-2 border-ink lg:col-span-7 dark:border-lime">
          {items.map((item, i) => (
            <Reveal key={item.title} delay={i * 90} className="group">
              <li className="flex items-start gap-6 border-b border-line py-6">
                <span className="w-10 shrink-0 pt-1 text-sm font-black tabular-nums text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="text-2xl font-black text-ink dark:text-on-ink">{item.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-muted">{item.description}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
