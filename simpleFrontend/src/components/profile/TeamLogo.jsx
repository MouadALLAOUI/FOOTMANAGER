import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { logoThumb } from '../../lib/thumb'
import { brandFrom } from '../../lib/brandColors'

// Renders a team logo locked to a square frame with contain-fit so logos are
// never cropped. Falls back to a color-aware initials tile using the team's
// primary color (or the `color` prop). Pass `src` (e.g. logoThumb(team)) or
// let it derive from `team.logo_url`.
// White text on dark brands, dark ink on light brands, so initials stay readable.
function readableTextOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
  if (!m) return 'text-white'
  const n = parseInt(m[1], 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
  return lum > 0.35 ? 'text-[#111313]' : 'text-white'
}

export default function TeamLogo({
  team,
  src,
  name,
  color,
  className = 'size-10',
  rounded = 'rounded-xl',
  fontSize = 'text-xs',
  ring = '',
  bg = '',
  onClick,
  to,
  target,
  rel,
  alt = '',
}) {
  const displayName = name ?? team?.name ?? ''
  const imageSrc = src ?? logoThumb(team)
  const brand = brandFrom(color || team?.primary_color)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [imageSrc])

  const trimmed = displayName.trim()
  const words = trimmed.split(/\s+/).filter(Boolean)
  const twoChars = words.length >= 2
    ? (words[0].slice(0, 1) + words[1].slice(0, 1))
    : trimmed.slice(0, 2) || 'ف'

  const inner = imageSrc && !failed ? (
    <img
      src={imageSrc}
      alt={displayName || alt || 'logo'}
      crossOrigin="anonymous"
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${bg || 'bg-slate-100'} ${rounded} ${className} ${ring}`}
    />
  ) : (
    <span
      style={{ backgroundColor: brand || '#1F7A4D' }}
      className={`grid shrink-0 place-items-center font-black ${readableTextOn(brand || '#1F7A4D')} ${rounded} ${className} ${ring}`}
    >
      <span className={fontSize}>{twoChars}</span>
    </span>
  )

  if (to) {
    const fillCls = /\b(?:size-full|w-full|h-full)\b/.test(className)
      ? ' flex size-full items-center justify-center'
      : ' inline-flex items-center justify-center'
    return (
      <Link
        to={to}
        target={target}
        rel={rel || (target === '_blank' ? 'noopener noreferrer' : undefined)}
        onClick={onClick}
        aria-label={displayName || 'logo'}
        className={`shrink-0 leading-none cursor-pointer touch-manipulation transition-transform hover:opacity-85 active:scale-95 ${rounded}${fillCls}`}
      >
        {inner}
      </Link>
    )
  }

  if (!onClick) return inner

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={displayName || 'logo'}
      className="shrink-0 leading-none cursor-pointer touch-manipulation transition-transform hover:opacity-85 active:scale-95 rounded-xl"
    >
      {inner}
    </button>
  )
}