import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'
import ImageSlot from '../../components/public/ImageSlot'

const values = ['trust', 'community', 'professional', 'inclusive']

export default function AboutWho() {
  const { t } = useTranslation()

  return (
    <section id="about-who" className="scroll-mt-[110px] bg-white py-14 lg:py-14">
      <div className="mx-auto grid max-w-[1400px] gap-14 px-6 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <h2 className="text-3xl font-black leading-[1.1] text-ink dark:text-on-ink lg:text-5xl">{t('about.who.title')}</h2>
          <p className="mt-4 text-xl font-bold text-ink dark:text-on-ink">{t('about.who.subtitle')}</p>
          <p className="mt-6 text-base leading-[1.9] text-muted lg:text-lg">{t('about.who.p1')}</p>
          <p className="mt-4 text-base leading-[1.9] text-muted lg:text-lg">{t('about.who.p2')}</p>
        </Reveal>

        <Reveal delay={120} className="lg:col-span-7">
          <ImageSlot variant="team" className="aspect-[16/10] w-full" />
          <h3 className="mt-10 text-2xl font-black text-ink dark:text-on-ink">{t('about.who.valuesTitle')}</h3>
          <ol className="mt-4 border-t-2 border-ink dark:border-lime">
            {values.map((key, i) => (
              <li
                key={key}
                className="flex items-center gap-6 border-b border-line py-5 transition-colors duration-300 hover:bg-lime/25"
              >
                <span className="w-12 shrink-0 text-sm font-black tabular-nums text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-2xl font-black text-ink dark:text-on-ink">{t(`about.who.values.${key}`)}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  )
}
