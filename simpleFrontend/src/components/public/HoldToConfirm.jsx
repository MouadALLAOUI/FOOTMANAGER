import { useEffect, useRef, useState } from 'react'

// A commitment button: press and hold until the bar fills, then it fires. Releasing early cancels.
// Keyboard works too: hold Enter or Space. Reduced motion users still hold, the bar just appears without easing.
export default function HoldToConfirm({ label, hint, onConfirm, disabled = false, busy = false, holdMs = 1100, className = '' }) {
  const [progress, setProgress] = useState(0)
  const frame = useRef(0)
  const startedAt = useRef(0)
  const firedRef = useRef(false)

  const stop = () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    if (!firedRef.current) setProgress(0)
  }

  const start = () => {
    if (disabled || busy || frame.current) return
    firedRef.current = false
    startedAt.current = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - startedAt.current) / holdMs)
      setProgress(p)
      if (p >= 1) {
        firedRef.current = true
        frame.current = 0
        onConfirm?.()
        setTimeout(() => setProgress(0), 300)
        return
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const onKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault()
      start()
    }
  }
  const onKeyUp = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      stop()
    }
  }

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      aria-describedby={hint ? 'hold-hint' : undefined}
      className={`relative isolate inline-flex min-h-12 cursor-pointer select-none items-center justify-center overflow-hidden bg-lime px-6 text-sm font-black text-lime-ink disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 start-0 -z-10 w-full origin-left bg-ink transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
      <span className="relative" style={{ color: progress > 0.5 ? 'var(--bg-main)' : undefined }}>
        {busy ? '...' : label}
      </span>
      {hint && (
        <span id="hold-hint" className="sr-only">
          {hint}
        </span>
      )}
    </button>
  )
}
