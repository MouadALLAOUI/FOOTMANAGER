import { Link } from 'react-router-dom'
import { ArrowLeft, Megaphone } from 'lucide-react'
import Reveal from '../matches/reveal'

// A visible door for sponsors and advertisers. Leads to the contact page.
export default function AdvertiseCta() {
  return (
    <section aria-labelledby="advertise-title" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-16">
      <Reveal>
        <Link
          to="/contact"
          className="group flex flex-wrap items-center justify-between gap-6 border-y-[3px] border-ink py-8 text-ink transition-colors duration-300 hover:bg-lime/15 focus-visible:outline-2 focus-visible:outline-lime motion-reduce:transition-none dark:border-lime dark:text-on-ink"
        >
          <span className="flex items-center gap-5">
            <span className="grid size-14 shrink-0 place-items-center bg-band text-lime">
              <Megaphone className="size-6" aria-hidden="true" />
            </span>
            <span>
              <span id="advertise-title" className="block text-2xl font-black lg:text-3xl">
                أعلن معنا
              </span>
              <span className="mt-1 block text-base text-muted">
                وصّل علامتك التجارية إلى جمهور المباريات والبطولات في المغرب.
              </span>
            </span>
          </span>
          <ArrowLeft className="size-7 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  )
}
