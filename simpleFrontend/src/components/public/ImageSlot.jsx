import { useTranslation } from 'react-i18next'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faImage } from '@fortawesome/free-solid-svg-icons'

// A marked place for a picture the owner has not supplied yet. Replace it with a real <img> later.
export default function ImageSlot({ label, className = '' }) {
  const { t } = useTranslation()
  const text = label ?? t('common.imagePlaceholder', { defaultValue: 'مكان الصورة' })

  // A caller's own background wins; otherwise the slot uses the light paper tone.
  const hasBg = /(^|\s)bg-/.test(className)

  return (
    <div
      role="img"
      aria-label={text}
      className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-ink/25 text-muted ${hasBg ? '' : 'bg-paper-2'} ${className}`}
    >
      <FontAwesomeIcon icon={faImage} className="size-8" aria-hidden="true" />
      <span className="text-sm font-bold">{text}</span>
    </div>
  )
}
