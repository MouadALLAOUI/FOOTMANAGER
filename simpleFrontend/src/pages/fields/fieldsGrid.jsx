import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faCalendarCheck,
  faClock,
  faHeart,
  faMapPin,
  faStar,
} from '@fortawesome/free-solid-svg-icons'
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons'
import { formatCount } from '../../lib/adapters'
import { hideBrokenImage } from '../../lib/imageErrors'

function FieldCard({ card, liked, onToggleLike, onBook, variant }) {
  const { t, i18n } = useTranslation()
  const horizontal = variant === 'list'

  return (
    <article
      className={`group overflow-hidden rounded-xl bg-white dark:bg-[#1B201D] border border-line dark:border-[#303832] text-ink dark:text-on-ink shadow-sm transition-[color,background-color,border-color,opacity,transform,box-shadow] ${
        horizontal ? 'flex flex-col sm:flex-row' : 'flex flex-col'
      }`}
    >
      <div className={`relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-800 to-slate-950 ${horizontal ? 'h-[220px] shrink-0 sm:w-[280px] sm:self-stretch' : 'h-[210px]'}`}>
        <div className="absolute inset-0 bg-[radial-gradient(120%_60%_at_50%_0%,rgba(255,255,255,0.25),transparent_60%)]" />
        <img
          src={card.image}
          alt={card.name}
          loading="lazy"
          decoding="async"
          onError={hideBrokenImage}
          className="relative size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
        />
        <span className="absolute top-3 end-3 rounded-md bg-lime px-2.5 py-0.5 text-xs font-black text-lime-ink">
          {t('fieldsPage.card.available')}
        </span>
        <button
          type="button"
          aria-label="favorite"
          onClick={() => onToggleLike(card)}
          className="absolute top-3 start-3 grid size-9 place-items-center rounded-full bg-white/20 text-white shadow-sm ring-1 ring-white/30 backdrop-blur-md transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-out hover:scale-110 active:scale-90"
        >
          <FontAwesomeIcon
            icon={liked ? faHeart : faHeartRegular}
            className="size-4 transition-transform duration-300 ease-out group-hover:scale-110"
          />
        </button>
        <span className="absolute bottom-3 start-3 flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <FontAwesomeIcon icon={faMapPin} className="size-3" />
          {t(`fieldsPage.toolbar.covers.${card.cover}`)}
        </span>
      </div>

      <div className={`flex min-w-0 flex-1 flex-col p-6`}>
        <div className="flex items-center justify-between gap-2">
          {card.reviews > 0 && (
            <span className="flex items-center gap-1.5">
              <FontAwesomeIcon icon={faStar} className="size-4 text-amber-400" />
              <span className="text-sm font-bold text-amber-500 dark:text-amber-400">{card.rating}</span>
              <span className="text-xs text-muted dark:text-[#B2B9B3]">({formatCount(card.reviews, i18n.language)})</span>
            </span>
          )}
          <span className="rounded-full bg-slate-100 dark:bg-[#252B27] px-3 py-1 text-[11px] font-bold text-slate-600 dark:text-[#B2B9B3]">
            {t(`fieldsPage.search.types.${card.type}`)}
          </span>
        </div>

        <h3 className="mt-2 truncate text-base font-black text-ink dark:text-on-ink">{card.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted dark:text-[#B2B9B3]">
          <FontAwesomeIcon icon={faMapPin} className="size-3.5 text-muted dark:text-[#B2B9B3]" />
          {card.city}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-muted dark:text-[#B2B9B3]">
          <FontAwesomeIcon icon={faClock} className="size-3.5 text-muted dark:text-[#B2B9B3]" />
          {card.isOpen ? t('fieldsPage.card.openNow') : t('fieldsPage.card.closed')}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line dark:border-[#303832] pt-4 sm:mt-5">
          <div>
            <p className="text-lg font-black text-[#16834A] dark:text-[#D0FF38]">
              {formatCount(card.price, i18n.language)} <span className="text-sm font-semibold">{t('fieldsPage.card.currency')}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted dark:text-[#B2B9B3]">{t('fieldsPage.card.perHour')}</p>
          </div>
          <button
            type="button"
            onClick={() => onBook(card)}
            className="flex h-12 items-center gap-2 rounded-lg bg-lime dark:bg-[#D0FF38] px-5 text-sm font-black text-lime-ink hover:brightness-105 shadow-xs transition-[color,background-color,border-color,opacity,transform,box-shadow] active:scale-[0.97]"
          >
            <FontAwesomeIcon icon={faCalendarCheck} className="size-4" />
            {t('fieldsPage.card.book')}
          </button>
        </div>
      </div>
    </article>
  )
}

export default function FieldsGrid({ fields, view, onBook }) {
  const [liked, setLiked] = useState({})

  const toggleLike = (card) => {
    setLiked((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
  }

  if (view === 'list') {
    return (
      <div className="mt-8 flex flex-col gap-6">
        {fields.map((card) => (
          <FieldCard
            key={card.id}
            card={card}
            variant="list"
            liked={!!liked[card.id]}
            onToggleLike={toggleLike}
            onBook={onBook}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {fields.map((card) => (
        <FieldCard key={card.id} card={card} liked={!!liked[card.id]} onToggleLike={toggleLike} onBook={onBook} />
      ))}
    </div>
  )
}
