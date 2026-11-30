import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'

const AUTOPLAY_MS = 5000

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const onChange = () => setReduce(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])
  return reduce
}

function formatDate(value) {
  if (!value) return ''
  const d = new Date(`${value}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('ar-MA', { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
}

// Home slider of achievements (certificates and photos). Hidden when nothing is published.
export default function AchievementsSlider() {
  const [items, setItems] = useState([])
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const trackRef = useRef(null)
  const reduce = usePrefersReducedMotion()

  useEffect(() => {
    let alive = true
    api
      .get('/v1/achievements')
      .then((r) => {
        if (alive) setItems(Array.isArray(r.data?.data) ? r.data.data : [])
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const go = useCallback(
    (target) => {
      const track = trackRef.current
      if (!track || items.length === 0) return
      const next = (target + items.length) % items.length
      track.children[next]?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'center',
      })
      setIndex(next)
    },
    [items.length, reduce],
  )

  // Autoplay: stops on hover or focus, and never runs when motion is reduced.
  useEffect(() => {
    if (paused || reduce || items.length < 2) return undefined
    const id = setInterval(() => go(index + 1), AUTOPLAY_MS)
    return () => clearInterval(id)
  }, [paused, reduce, items.length, index, go])

  // Follow the slide closest to the centre when the user swipes.
  const onScroll = () => {
    const track = trackRef.current
    if (!track) return
    const centre = track.getBoundingClientRect().left + track.clientWidth / 2
    let best = 0
    let bestDistance = Infinity
    Array.from(track.children).forEach((el, i) => {
      const r = el.getBoundingClientRect()
      const distance = Math.abs(r.left + r.width / 2 - centre)
      if (distance < bestDistance) {
        bestDistance = distance
        best = i
      }
    })
    setIndex(best)
  }

  if (items.length === 0) return null

  return (
    <section
      aria-roledescription="carousel"
      aria-label="إنجازات أجي نقصرو"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative mx-auto mt-5 w-full max-w-5xl px-4 sm:px-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm sm:text-base font-black text-white">
          <Award className="size-4 text-[#D0FF38]" aria-hidden="true" />
          إنجازاتنا
        </h2>
        {items.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="الإنجاز السابق"
              className="grid size-9 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ChevronRight className="size-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="الإنجاز التالي"
              className="grid size-9 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
      >
        {items.map((a, i) => (
          <article
            key={a.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} من ${items.length}`}
            className="relative w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl border border-white/15 bg-white/5 sm:w-[46%] lg:w-[31%]"
          >
            <img
              src={a.image_url}
              alt={a.title}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 pt-10 text-start">
              <p className="line-clamp-1 text-sm font-black text-white">{a.title}</p>
              <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-white/75">
                {[a.tournament?.name, formatDate(a.achieved_on)].filter(Boolean).join(' · ')}
              </p>
            </div>
          </article>
        ))}
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" role="tablist" aria-label="اختيار الإنجاز">
          {items.map((a, i) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`الإنجاز ${i + 1}`}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === index ? 'w-6 bg-[#D0FF38]' : 'w-1.5 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
