import { useTranslation } from 'react-i18next'
import Reveal from '../matches/reveal'

export default function AboutVision() {
  const { t } = useTranslation()

  return (
    <section className="bg-white py-14 lg:py-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <div className="grid gap-10 lg:grid-cols-12">
            <h2 className="text-4xl font-black leading-[1.2] text-ink dark:text-on-ink lg:col-span-7 lg:text-4xl">
              {t('about.vision.title')}
            </h2>
            <div className="space-y-5 border-s-[3px] border-lime ps-6 lg:col-span-5">
              <p className="text-base leading-[2] text-muted lg:text-lg">{t('about.vision.p1')}</p>
              <p className="text-base leading-[2] text-muted lg:text-lg">{t('about.vision.p2')}</p>
              <p className="pt-2 text-sm font-bold text-ink dark:text-on-ink">{t('about.vision.subtitle')}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
