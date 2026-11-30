import { Link } from 'react-router-dom'
import { Megaphone, ArrowLeft } from 'lucide-react'

// A visible door for sponsors and advertisers. Leads to the contact page.
export default function AdvertiseCta() {
  return (
    <section aria-labelledby="advertise-title" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/contact"
        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white p-6 transition-colors hover:bg-paper dark:border-[#303832] dark:bg-[#1B201D] dark:hover:bg-[#252B27]"
      >
        <span className="flex items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lime text-lime-ink">
            <Megaphone className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span id="advertise-title" className="block text-base font-black text-ink dark:text-on-ink">
              أعلن معنا
            </span>
            <span className="mt-1 block text-sm text-muted dark:text-[#B2B9B3]">
              وصّل علامتك التجارية إلى جمهور المباريات والبطولات في المغرب.
            </span>
          </span>
        </span>
        <ArrowLeft className="size-5 text-ink rtl:rotate-180 dark:text-on-ink" aria-hidden="true" />
      </Link>
    </section>
  )
}
