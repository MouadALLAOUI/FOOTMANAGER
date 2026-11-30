import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFutbol, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import Reveal from '../matches/reveal'

export default function AboutCta() {
  const { t } = useTranslation()

  return (
    <section className="bg-paper pb-24 pt-20 lg:pb-32 lg:pt-28">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <div className="grid gap-10 bg-lime p-8 text-lime-ink lg:grid-cols-12 lg:items-end lg:p-16">
            <div className="lg:col-span-7">
              <h2 className="text-4xl font-black leading-[1.2] lg:text-6xl">{t('about.cta.title')}</h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed lg:text-lg">{t('about.cta.subtitle')}</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                to="/register"
                className="flex h-14 items-center justify-center gap-3 rounded-lg bg-band px-8 text-base font-black text-on-ink transition-transform duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <FontAwesomeIcon icon={faUserPlus} className="size-5" aria-hidden="true" />
                {t('about.cta.primary')}
              </Link>
              <Link
                to="/fields"
                className="flex h-14 items-center justify-center gap-3 rounded-lg border-2 border-ink px-8 text-base font-black text-ink transition-colors duration-300 hover:bg-band hover:text-on-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <FontAwesomeIcon icon={faFutbol} className="size-5" aria-hidden="true" />
                {t('about.cta.secondary')}
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
