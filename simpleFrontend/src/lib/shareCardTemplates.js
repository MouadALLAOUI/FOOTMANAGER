import { useEffect, useState } from 'react'

// Designs a committee can choose for shareable cards. Each design is applied
// through a data-theme attribute on the card (see the share-card rules in index.css).
export const SHARE_TEMPLATES = [
  { id: 'night', label: 'ليلي', hint: 'داكن مع أخضر ليموني', swatch: 'linear-gradient(135deg,#0c1424,#0f172a)' },
  { id: 'pitch', label: 'الملعب', hint: 'أخضر عميق كأرضية الملعب', swatch: 'linear-gradient(135deg,#0B3D25,#0A2A1A)' },
  { id: 'day', label: 'نهاري', hint: 'فاتح وواضح للطباعة', swatch: 'linear-gradient(135deg,#ffffff,#E9F5EC)' },
]

export const SHARE_TEMPLATE_KEY = 'aji_share_template'

export function getShareTemplateId() {
  try {
    const saved = localStorage.getItem(SHARE_TEMPLATE_KEY)
    return SHARE_TEMPLATES.some((t) => t.id === saved) ? saved : 'night'
  } catch {
    return 'night'
  }
}

export function setShareTemplateId(id) {
  try {
    localStorage.setItem(SHARE_TEMPLATE_KEY, id)
    window.dispatchEvent(new Event('aji_share_template_changed'))
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
}

// Current design id, kept in sync across the page.
export function useShareTemplateId() {
  const [id, setId] = useState(getShareTemplateId)
  useEffect(() => {
    const onChange = () => setId(getShareTemplateId())
    window.addEventListener('aji_share_template_changed', onChange)
    return () => window.removeEventListener('aji_share_template_changed', onChange)
  }, [])
  return id
}
