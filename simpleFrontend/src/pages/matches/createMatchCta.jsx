import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons'
import ImageSlot from '../../components/public/ImageSlot'
import Reveal from './reveal'

export default function CreateMatchCta({ onCreate, onExplore }) {
  const { t } = useTranslation()

  return (
    <section id="create-match" className="scroll-mt-24 bg-white pb-16 pt-14 lg:pb-32 lg:pt-14">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal>
          <div className="grid gap-10 bg-band p-6 text-on-ink lg:grid-cols-12 lg:items-center lg:gap-14 lg:p-7">
            <div className="lg:col-span-6">
              <h2 className="text-4xl font-black leading-[1.15] lg:text-4xl">{t('matchesPage.cta.title')}</h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-on-ink/75 lg:text-lg">{t('matchesPage.cta.description')}</p>

              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onCreate}
                  className="flex h-14 cursor-pointer items-center justify-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <FontAwesomeIcon icon={faPlus} className="size-5" aria-hidden="true" />
                  {t('matchesPage.cta.create')}
                </button>
                <button
                  type="button"
                  onClick={onExplore}
                  className="flex h-14 cursor-pointer items-center justify-center gap-3 border-2 border-on-ink/40 px-8 text-base font-black text-on-ink transition-[transform,border-color,color] duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <FontAwesomeIcon icon={faMagnifyingGlass} className="size-5" aria-hidden="true" />
                  {t('matchesPage.cta.explore')}
                </button>
              </div>
            </div>

            <ImageSlot variant="trophy" className="aspect-[4/3] border-on-ink/30 bg-on-ink/5 text-on-ink/70 lg:col-span-6 dark:bg-on-ink/5" />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
