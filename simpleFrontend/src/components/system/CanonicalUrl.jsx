import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const ORIGIN = 'https://www.ajin9essro.com'

// Every route points its canonical at itself: www host, path only (no query string, no trailing slash).
export default function CanonicalUrl() {
  const { pathname } = useLocation()

  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/'
    const url = `${ORIGIN}${path}`

    let link = document.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'canonical')
      document.head.appendChild(link)
    }
    link.setAttribute('href', url)

    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
    document.querySelector('meta[name="twitter:url"]')?.setAttribute('content', url)
  }, [pathname])

  return null
}
