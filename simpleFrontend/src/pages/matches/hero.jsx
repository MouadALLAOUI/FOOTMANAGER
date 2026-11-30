import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons'
import ImageSlot from '../../components/public/ImageSlot'

export default function MatchesHero() {
  const { t } = useTranslation()

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section className="relative overflow-hidden bg-band text-on-ink">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-6 pb-16 pt-28 lg:grid-cols-12 lg:items-end lg:pb-16 lg:pt-36">
        <div className="lg:col-span-7">
          <h1 className="text-3xl font-black leading-[1.05] sm:text-4xl lg:text-6xl">{t('matchesPage.hero.title')}</h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-on-ink/80 lg:text-lg">{t('matchesPage.hero.subtitle')}</p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => scrollTo('create-match')}
              className="flex h-14 cursor-pointer items-center justify-center gap-3 rounded-lg bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <FontAwesomeIcon icon={faPlus} className="size-5" aria-hidden="true" />
              {t('matchesPage.hero.create')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('opponent-teams')}
              className="flex h-14 cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-on-ink/40 px-8 text-base font-black text-on-ink transition-[transform,border-color,color] duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <FontAwesomeIcon icon={faMagnifyingGlass} className="size-5" aria-hidden="true" />
              {t('matchesPage.hero.search')}
            </button>
          </div>
        </div>

        <ImageSlot variant="kick" className="min-h-[300px] border-on-ink/30 bg-on-ink/5 text-on-ink/70 lg:col-span-5 lg:min-h-[420px] dark:bg-on-ink/5" />
      </div>
    </section>
  )
}
