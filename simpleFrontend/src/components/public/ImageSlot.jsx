import { useTranslation } from 'react-i18next'
import AnimeArt from './AnimeArt'

// A picture place. Until a real photo is supplied, it shows a simple anime-style illustration in the site colours.
export default function ImageSlot({ label, variant = 'stadium', className = '' }) {
  const { t } = useTranslation()
  const text = label ?? t('common.imagePlaceholder', { defaultValue: 'صورة توضيحية' })

  return (
    <div role="img" aria-label={text} className={`relative overflow-hidden rounded-2xl border border-line bg-paper-2 ${className}`}>
      <AnimeArt variant={variant} />
    </div>
  )
}
