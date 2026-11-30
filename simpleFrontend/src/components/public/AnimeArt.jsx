// Simple flat anime-style illustrations in the site's own colours. Used wherever a photo will go later.
// Colours come from the theme tokens, so the art follows light and dark mode.

const SKIN = '#F4C7A1'
const INK = 'var(--text-main)'
const LIME = 'var(--brand-lime)'
const PITCH = 'var(--band-ink)'
const PAPER = 'var(--bg-secondary)'

// A small anime footballer: big head, spiky hair, big eyes, a jersey in the given colour.
function Kid({ x, y, shirt = LIME, hair = INK, scale = 1, kick = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="0" cy="-64" r="28" fill={SKIN} />
      <path d="M-30 -66 Q-26 -104 0 -98 Q14 -110 30 -92 Q34 -76 28 -66 Q14 -80 -2 -76 Q-18 -72 -30 -66Z" fill={hair} />
      <ellipse cx="-10" cy="-62" rx="4" ry="6" fill="#111" />
      <ellipse cx="10" cy="-62" rx="4" ry="6" fill="#111" />
      <path d="M-22 -42 L22 -42 L26 14 L-26 14Z" fill={shirt} />
      {kick ? (
        <>
          <path d="M18 -30 L52 -40 L56 -30 L22 -18Z" fill={SKIN} />
          <path d="M-12 14 L-20 60 L-4 60 L4 16Z" fill={INK} />
          <path d="M8 14 L56 -4 L62 8 L14 26Z" fill={INK} />
        </>
      ) : (
        <>
          <path d="M-20 -30 L-34 0 L-26 4 L-14 -20Z" fill={SKIN} />
          <path d="M20 -30 L34 0 L26 4 L14 -20Z" fill={SKIN} />
          <path d="M-14 14 L-18 60 L-2 60 L2 14Z" fill={INK} />
          <path d="M2 14 L6 60 L22 60 L14 14Z" fill={INK} />
        </>
      )}
    </g>
  )
}

function Ball({ x, y, r = 12 }) {
  return <circle cx={x} cy={y} r={r} fill="#FFFFFF" stroke={INK} strokeWidth="3" />
}

function Pitch() {
  return (
    <g>
      <rect x="0" y="230" width="400" height="70" fill={PITCH} />
      <path d="M0 230 L400 230" stroke={LIME} strokeWidth="3" />
      <ellipse cx="200" cy="230" rx="56" ry="14" fill="none" stroke={LIME} strokeWidth="2" opacity=".6" />
    </g>
  )
}

const SCENES = {
  // One player striking the ball, with motion lines.
  kick: () => (
    <>
      <rect width="400" height="300" fill={PAPER} />
      <circle cx="330" cy="72" r="44" fill={LIME} opacity=".85" />
      <Pitch />
      <path d="M70 170 L110 170 M60 190 L104 190 M80 210 L110 210" stroke={LIME} strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(170 230)">
        <Kid x={0} y={0} kick />
      </g>
      <Ball x={292} y={206} />
    </>
  ),

  // Three players of one team, side by side.
  team: () => (
    <>
      <rect width="400" height="300" fill={PAPER} />
      <circle cx="70" cy="60" r="38" fill={LIME} opacity=".8" />
      <Pitch />
      <g transform="translate(200 240)">
        <Kid x={-96} y={0} scale={0.9} shirt={INK} hair={LIME} />
        <Kid x={0} y={0} scale={1.05} />
        <Kid x={96} y={0} scale={0.9} shirt={INK} hair="#7A4B2A" />
      </g>
    </>
  ),

  // Stands in rows of little fans and floodlights over the pitch.
  stadium: () => (
    <>
      <rect width="400" height="300" fill={PAPER} />
      <path d="M0 110 Q200 40 400 110 L400 150 L0 150Z" fill={PITCH} opacity=".85" />
      {[0, 1, 2].map((row) =>
        Array.from({ length: 16 }).map((_, i) => (
          <circle key={`${row}-${i}`} cx={14 + i * 25} cy={70 - row * 14 + (i % 2) * 2} r="6" fill={row === 1 ? LIME : INK} opacity={0.5 + row * 0.15} />
        )),
      )}
      <rect x="0" y="150" width="400" height="150" fill={PITCH} />
      <path d="M200 150 L200 300 M120 150 L280 150 L280 230 L120 230Z" stroke={LIME} strokeWidth="2.5" fill="none" opacity=".7" />
      <circle cx="200" cy="200" r="32" stroke={LIME} strokeWidth="2.5" fill="none" opacity=".7" />
      <path d="M40 20 L40 110 M360 20 L360 110" stroke={INK} strokeWidth="4" />
      <rect x="28" y="12" width="24" height="10" rx="3" fill={LIME} />
      <rect x="348" y="12" width="24" height="10" rx="3" fill={LIME} />
    </>
  ),

  // A cup with a star, for achievements and tournaments.
  trophy: () => (
    <>
      <rect width="400" height="300" fill={PAPER} />
      <circle cx="200" cy="150" r="90" fill={LIME} opacity=".25" />
      <path d="M150 90 L250 90 L238 170 Q200 200 162 170Z" fill={LIME} stroke={INK} strokeWidth="4" />
      <path d="M150 104 Q118 104 124 128 Q130 150 160 150" fill="none" stroke={INK} strokeWidth="6" />
      <path d="M250 104 Q282 104 276 128 Q270 150 240 150" fill="none" stroke={INK} strokeWidth="6" />
      <rect x="188" y="196" width="24" height="26" fill={INK} />
      <rect x="160" y="222" width="80" height="16" rx="4" fill={INK} />
      <path d="M200 110 L206 124 L220 125 L209 134 L213 148 L200 140 L187 148 L191 134 L180 125 L194 124Z" fill="#FFFFFF" />
      <path d="M80 60 L86 72 L100 72 L89 81 L93 94 L80 86 L67 94 L71 81 L60 72 L74 72Z" fill={INK} opacity=".4" />
      <path d="M330 220 L334 230 L345 230 L336 237 L339 248 L330 241 L321 248 L324 237 L315 230 L326 230Z" fill={LIME} />
    </>
  ),

  // Ball and a crowd of small fans with raised hands.
  fans: () => (
    <>
      <rect width="400" height="300" fill={PAPER} />
      <circle cx="320" cy="60" r="36" fill={LIME} opacity=".8" />
      <Pitch />
      <g transform="translate(90 240)">
        <Kid x={0} y={0} scale={0.8} shirt={INK} hair="#2B2B2B" />
      </g>
      <g transform="translate(210 240)">
        <Kid x={0} y={0} scale={0.8} shirt={LIME} hair="#7A4B2A" />
      </g>
      <Ball x={200} y={256} r={10} />
    </>
  ),
}

export const ART_VARIANTS = Object.keys(SCENES)

// Pick a variant by a stable key so a page keeps the same picture on every load.
export function artFor(key) {
  const sum = String(key || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return ART_VARIANTS[sum % ART_VARIANTS.length]
}

export default function AnimeArt({ variant = 'stadium', className = '' }) {
  const Scene = SCENES[variant] || SCENES.stadium
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={`size-full ${className}`} aria-hidden="true" focusable="false">
      <Scene />
    </svg>
  )
}
