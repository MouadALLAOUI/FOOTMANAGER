import { RectangleVertical } from 'lucide-react'

export function YellowCardIcon(props) {
  return <RectangleVertical aria-hidden="true" {...props} className={`fill-amber-400 text-amber-500 ${props.className || ''}`} />
}

export function RedCardIcon(props) {
  return <RectangleVertical aria-hidden="true" {...props} className={`fill-red-500 text-red-500 ${props.className || ''}`} />
}

export function HeadingIcon({ icon: Icon }) {
  return Icon ? <Icon aria-hidden="true" className="size-4" /> : null
}

export function IconSlot({ icon, className = 'size-4' }) {
  if (typeof icon === 'string') return icon
  if (!icon) return null
  const Icon = icon
  return <Icon aria-hidden="true" className={className} />
}
