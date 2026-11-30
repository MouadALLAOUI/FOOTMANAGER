import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Heart, MapPin, Star, Users } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { toStadiumCard } from '../../lib/adapters'
import { hideBrokenImage } from '../../lib/imageErrors'
import { useVisitorCity } from '../../lib/visitorLocation'
import BookingModal from '../../components/public/BookingModal'
import { usePublicActions } from '../../components/public/usePublicActions'
import Reveal from '../matches/reveal'
import SectionHead from '../matches/sectionHead'

function FieldCard({ card, liked, onToggleLike, onBook }) {
  return (
    <article className="group flex w-[270px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm sm:w-[300px]">
      <div className="relative aspect-[4/3] overflow-hidden bg-band">
        <img
          src={card.image}
          alt={card.name}
          loading="lazy"
          decoding="async"
          onError={hideBrokenImage}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
        />
        <span className="absolute start-0 top-0 bg-lime px-3 py-1 text-xs font-black text-lime-ink">
          {card.isOpen ? 'متاح الآن' : 'متاح للحجز'}
        </span>
        <button
          type="button"
          onClick={() => onToggleLike(card)}
          aria-label="إضافة للمفضلة"
          aria-pressed={liked}
          className="absolute end-0 top-0 grid size-10 cursor-pointer place-items-center bg-band text-on-ink focus-visible:outline-2 focus-visible:outline-lime"
        >
          <Heart className={`size-4 ${liked ? 'fill-lime text-lime' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-lg font-black text-ink dark:text-on-ink">{card.name}</h3>
            {card.rating != null && (
              <span className="flex shrink-0 items-center gap-1 text-sm font-black text-ink dark:text-on-ink">
                <Star className="size-4 fill-lime text-lime" aria-hidden="true" />
                {card.rating}
              </span>
            )}
          </div>
          <p className="mt-2 flex items-center gap-1.5 truncate text-sm font-semibold text-muted">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{card.location}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-muted">
            <Users className="size-4 shrink-0" aria-hidden="true" />
            {card.format || 'عشب اصطناعي'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <div>
            {!card.price || Number(card.price) === 0 ? (
              <p className="text-sm font-bold text-ink dark:text-on-ink">السعر عند التواصل</p>
            ) : (
              <>
                <p className="text-xl font-black tabular-nums text-ink dark:text-on-ink">{Math.round(Number(card.price))} درهم</p>
                <p className="text-xs font-semibold text-muted">لكل ساعة</p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => onBook(card)}
            className="min-h-11 cursor-pointer bg-ink px-5 text-sm font-black text-paper transition-colors duration-300 hover:bg-lime hover:text-lime-ink focus-visible:outline-2 focus-visible:outline-lime dark:bg-lime dark:text-lime-ink dark:hover:bg-on-ink motion-reduce:transition-none"
          >
            احجز الآن
          </button>
        </div>
      </div>
    </article>
  )
}

export default function AvailableFields() {
  const navigate = useNavigate()
  const [liked, setLiked] = useState({})
  const [booking, setBooking] = useState(null)
  const city = useVisitorCity()
  const { data, loading } = useApi(
    () => api.get('/v1/home', { params: city ? { city_id: city.id } : {} }).then((r) => r.data.data),
    [city?.id ?? null],
  )

  const { openBooking } = usePublicActions({ onBooking: setBooking })

  const cards = (data?.top_stadiums || []).map(toStadiumCard)

  const toggleLike = (card) => {
    const key = card.id ?? card.name
    setLiked((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  if (!loading && cards.length === 0) return null

  return (
    <section id="fields" aria-labelledby="fields-heading" className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:py-20">
      <Reveal>
        <SectionHead
          index="06"
          title="ملاعب القرب المتاحة للحجز"
          subtitle="اختر الملعب الأنسب لفريقك واحجز توقيتك المفضل بسهولة وسرعة."
          action={
            <Link to="/stadiums" className="inline-flex items-center gap-2 text-base font-black text-ink underline-offset-4 hover:underline dark:text-on-ink">
              عرض كافة الملاعب
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </Link>
          }
        />
      </Reveal>

      <div className="mt-10 flex snap-x gap-5 overflow-x-auto no-scrollbar px-1 pb-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-[380px] w-[270px] shrink-0 animate-pulse bg-paper-2 sm:w-[300px]" />
            ))
          : cards.map((card, idx) => (
              <FieldCard
                key={card.id ?? `${card.name}-${idx}`}
                card={card}
                liked={Boolean(liked[card.id ?? card.name])}
                onToggleLike={toggleLike}
                onBook={openBooking}
              />
            ))}
      </div>

      {booking && <BookingModal stadium={booking} onClose={() => setBooking(null)} />}
    </section>
  )
}
