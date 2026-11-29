import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFutbol, faPlus } from '@fortawesome/free-solid-svg-icons'

const variants = {
  live: {
    title: 'emptyTitle',
    description: 'emptyDescription',
    button: 'emptyButton',
    ring: 'bg-red-50',
    iconColor: 'text-red-300',
  },
  teams: {
    title: 'emptyTitle',
    description: 'emptyDescription',
    button: 'emptyButton',
    ring: 'bg-green-50',
    iconColor: 'text-green-300',
  },
}

export default function EmptyState({ variant, onAction }) {
  const { t } = useTranslation()
  const v = variants[variant] ?? variants.teams

  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-line dark:border-[#303832] bg-paper dark:bg-[#1B201D] px-6 py-8 text-center md:py-16">
      <div className="relative">
        <span className={`grid size-16 place-items-center rounded-full md:size-24 ${v.ring}`}>
          <FontAwesomeIcon icon={faFutbol} className={`size-8 md:size-12 ${v.iconColor}`} />
        </span>
        <span className="absolute -inset-3 -z-10 rounded-full bg-slate-100 dark:bg-[#252B27]" />
      </div>
      <h3 className="mt-5 text-2xl font-black text-ink dark:text-on-ink md:mt-7">
        {t(`matchesPage.${variant}.${v.title}`)}
      </h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted dark:text-[#B2B9B3]">
        {t(`matchesPage.${variant}.${v.description}`)}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="btn-ripple mt-6 flex h-12 items-center gap-2 rounded-2xl bg-lime dark:bg-[#D0FF38] px-8 text-sm font-black text-lime-ink shadow-md transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:brightness-105 active:scale-95 cursor-pointer md:mt-8"
      >
        <FontAwesomeIcon icon={faPlus} className="size-4" />
        {t(`matchesPage.${variant}.${v.button}`)}
      </button>
    </div>
  )
}
