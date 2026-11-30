import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowDown, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import ImageSlot from '../../components/public/ImageSlot'

export default function AboutHero() {
  const { t } = useTranslation()
  const features = t('about.benefits.items', { returnObjects: true }) || []

  const explore = () => {
    document.getElementById('about-who')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative overflow-hidden bg-band text-on-ink">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 pb-20 pt-32 lg:grid-cols-12 lg:items-end lg:pb-28 lg:pt-44">
        <div className="lg:col-span-7">
          <p className="text-base font-bold text-lime">{t('about.hero.badge')}</p>
          <h1 className="mt-5 text-5xl font-black leading-[1.05] sm:text-6xl lg:text-8xl">
            <span className="block">{t('about.hero.title1')}</span>
            <span className="mt-3 inline-block bg-lime px-4 pb-1 text-lime-ink">{t('about.hero.title2')}</span>
          </h1>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-on-ink/80 lg:text-lg">{t('about.hero.subtitle')}</p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/register"
              className="flex h-14 items-center justify-center gap-3 rounded-lg bg-lime px-8 text-base font-black text-lime-ink transition-[transform,background-color] duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <FontAwesomeIcon icon={faUserPlus} className="size-5" aria-hidden="true" />
              {t('about.hero.ctaJoin')}
            </Link>
            <button
              type="button"
              onClick={explore}
              className="flex h-14 cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-on-ink/40 px-8 text-base font-black text-on-ink transition-[transform,border-color,color] duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <FontAwesomeIcon icon={faArrowDown} className="size-5" aria-hidden="true" />
              {t('about.hero.ctaExplore')}
            </button>
          </div>
        </div>

        <ImageSlot className="min-h-[360px] border-on-ink/30 bg-on-ink/5 text-on-ink/70 lg:col-span-5 lg:min-h-[520px] dark:bg-on-ink/5" />
      </div>

      <div className="overflow-hidden border-y border-on-ink/15 py-4" aria-hidden="true">
        <div className="animate-ticker-marquee gap-10 whitespace-nowrap text-lg font-black text-on-ink/90">
          {[...features, ...features].map((item, i) => (
            <span key={i} className="flex items-center gap-10">
              {item.title}
              <span className="size-2.5 bg-lime" />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
