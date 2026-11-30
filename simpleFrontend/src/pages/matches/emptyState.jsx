import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFutbol, faPlus } from '@fortawesome/free-solid-svg-icons'

const variants = {
  live: { title: 'emptyTitle', description: 'emptyDescription', button: 'emptyButton' },
  teams: { title: 'emptyTitle', description: 'emptyDescription', button: 'emptyButton' },
}

export default function EmptyState({ variant, onAction }) {
  const { t } = useTranslation()
  const v = variants[variant] ?? variants.teams

  return (
    <div className="flex flex-col items-center justify-center border-2 border-dashed border-ink/25 bg-paper-2 px-6 py-12 text-center md:py-20">
      <FontAwesomeIcon icon={faFutbol} className="size-12 text-ink/40 dark:text-lime" aria-hidden="true" />
      <h3 className="mt-6 text-3xl font-black text-ink dark:text-on-ink">{t(`matchesPage.${variant}.${v.title}`)}</h3>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        {t(`matchesPage.${variant}.${v.description}`)}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-8 flex h-12 cursor-pointer items-center justify-center gap-2 bg-lime px-8 text-sm font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <FontAwesomeIcon icon={faPlus} className="size-4" aria-hidden="true" />
        {t(`matchesPage.${variant}.${v.button}`)}
      </button>
    </div>
  )
}
