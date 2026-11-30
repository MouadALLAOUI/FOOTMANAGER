import { useTranslation } from 'react-i18next'
import { MessageSquarePlus } from 'lucide-react'

// Testimonials stay empty until real ones exist: nothing is invented. Players and managers can ask for a review.
export default function Testimonials() {
  const { t } = useTranslation()

  const message = 'السلام عليكم، أود مشاركة رأيي حول منصة أجي نقصرو.'
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(message)}`

  return (
    <section aria-labelledby="testimonials-heading" className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 lg:py-20">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 id="testimonials-heading" className="text-3xl font-black leading-tight text-ink dark:text-on-ink lg:text-4xl">
            {t('landing.testimonials.title', 'آراء من الميدان')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted dark:text-[#B2B9B3] lg:text-base">
            {t('landing.testimonials.subtitle', 'تقييمات حقيقية من اللاعبين والمسيّرين ولجان البطولات.')}
          </p>
        </div>
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center justify-center gap-2 border-2 border-ink px-6 text-sm font-black text-ink transition-colors duration-300 hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime motion-reduce:transition-none dark:border-on-ink dark:text-on-ink dark:hover:bg-on-ink dark:hover:text-band"
        >
          <MessageSquarePlus className="size-4" aria-hidden="true" />
          {t('landing.testimonials.share', 'أرسل رأيك')}
        </a>
      </header>

      <div className="mt-10 flex min-h-[180px] flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/25 bg-paper-2 p-8 text-center dark:border-[#303832]">
        <p className="text-base font-black text-ink dark:text-on-ink">
          {t('landing.testimonials.emptyTitle', 'ستظهر هنا آراء المشاركين فور نشرها')}
        </p>
        <p className="max-w-md text-sm leading-relaxed text-muted dark:text-[#B2B9B3]">
          {t('landing.testimonials.emptyDesc', 'لا نعرض أي تقييم قبل أن يكون حقيقياً ومعتمداً من صاحبه.')}
        </p>
      </div>
    </section>
  )
}
