import { useEffect, useRef, useState } from 'react'
import api from '../../api/client'
import { useVisitorCity } from '../../lib/visitorLocation'

/** A random id for this visit; the server stores only a keyed hash of it. */
function visitId() {
  let sid = sessionStorage.getItem('ad_sid')
  if (!sid) {
    sid = crypto.randomUUID()
    sessionStorage.setItem('ad_sid', sid)
  }
  return sid
}

/**
 * One ad placement. Renders nothing when there is no running campaign (or ads are off).
 * A view counts once the ad is at least half visible for one second (spec §3.3).
 */
export default function AdSlot({ placement, className = '' }) {
  const city = useVisitorCity()
  const [ad, setAd] = useState(null)
  // A view only counts once the image is really on screen; a broken image hides the slot.
  const [loaded, setLoaded] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    let alive = true
    api
      .get('/v1/ads', { params: { placement, surface: 'web', sid: visitId(), city: city?.name || undefined } })
      .then((r) => {
        if (!alive) return
        setLoaded(false)
        setAd(r.data?.data || null)
      })
      .catch(() => alive && setAd(null))
    return () => {
      alive = false
    }
  }, [placement, city?.name])

  useEffect(() => {
    const el = ref.current
    if (!ad || !loaded || !el || typeof IntersectionObserver === 'undefined') return undefined
    let timer = null
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) {
          timer ??= setTimeout(() => {
            if (document.visibilityState !== 'visible') return void (timer = null)
            observer.disconnect()
            api.post(`/v1/ads/${ad.id}/impression`, { sid: visitId(), surface: 'web' }).catch(() => {})
          }, 1000)
        } else {
          clearTimeout(timer)
          timer = null
        }
      },
      { threshold: [0, 0.5] },
    )
    observer.observe(el)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [ad, loaded])

  if (!ad) return null

  const onClick = () => {
    api.post(`/v1/ads/${ad.id}/click`, { sid: visitId(), surface: 'web' }).catch(() => {})
  }

  const image = <img src={ad.image_url} alt={ad.alt || ''} onLoad={() => setLoaded(true)} onError={() => setAd(null)} className="block h-auto w-full object-cover" />

  return (
    <aside aria-label="إعلان" hidden={!loaded} className={`mx-auto w-full max-w-[1400px] px-5 sm:px-8 ${className}`}>
      <div ref={ref} className="relative overflow-hidden border border-line">
        {ad.target_url ? (
          <a
            href={ad.target_url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={onClick}
            className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            {image}
          </a>
        ) : (
          image
        )}
        <span className="pointer-events-none absolute start-2 top-2 bg-band px-2 py-0.5 text-xs font-bold text-on-ink">إعلان</span>
      </div>
    </aside>
  )
}
