import { useEffect, useRef, useState } from 'react'
import { formatCount } from '../../lib/adapters'

// Counts up to a real value once it scrolls into view. Shows the value at once for reduced motion.
export default function CountUp({ value, lang = 'ar', duration = 1400, className = '' }) {
  const ref = useRef(null)
  const doneRef = useRef(false)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (value == null) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce || doneRef.current || !('IntersectionObserver' in window)) {
      setShown(value)
      return
    }
    const el = ref.current
    if (!el) return

    let raf = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        doneRef.current = true
        const start = performance.now()
        const tick = (now) => {
          const p = Math.min(1, (now - start) / duration)
          setShown(Math.round(value * (1 - Math.pow(1 - p, 3))))
          if (p < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [value, duration])

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {value == null ? '…' : formatCount(shown, lang)}
    </span>
  )
}
