import { useTranslation } from 'react-i18next'
import { ArrowUp, MessageCircle } from 'lucide-react'
import Reveal from '../../matches/reveal'

export default function FinalCta() {
  const { t } = useTranslation()

  const scrollToDirectory = () => {
    document.getElementById('tournaments-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const defaultMessage = 'السلام عليكم، أود الاستفسار حول بطولات ودوريات كرة القدم في منصة أجي نقصرو.'
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(defaultMessage)}`

  return (
    <section aria-labelledby="final-cta-heading" className="bg-paper pb-24 pt-6 dark:bg-paper lg:pb-32">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <Reveal>
          <div className="grid gap-10 bg-lime p-8 text-lime-ink lg:grid-cols-12 lg:items-end lg:p-16">
            <div className="lg:col-span-7">
              <h2 id="final-cta-heading" className="text-4xl font-black leading-[1.2] lg:text-6xl">
                {t('public.tournaments.finalCta.title', 'هل تبحث عن منافسة قادمة أو ترغب في متابعة فريقك المفضّل؟')}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed lg:text-lg">
                {t(
                  'public.tournaments.finalCta.subtitle',
                  'انضم إلى مجتمع كرة القدم للهواة في المغرب، وكن جزءاً من تجربة رياضية متكاملة تجمع الشغف، التنافس، والروح الرياضية.',
                )}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={scrollToDirectory}
                className="flex h-14 cursor-pointer items-center justify-center gap-3 bg-band px-8 text-base font-black text-on-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <ArrowUp className="size-5" aria-hidden="true" />
                {t('public.tournaments.finalCta.exploreAll', 'تصفح كل البطولات')}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-14 items-center justify-center gap-3 border-2 border-ink px-8 text-base font-black text-ink transition-colors duration-300 hover:bg-ink hover:text-lime motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                {t('public.tournaments.finalCta.contactUs', 'تواصل مع إدارة المنصة')}
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
