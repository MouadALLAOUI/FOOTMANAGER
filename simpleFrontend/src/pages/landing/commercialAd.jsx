import { ExternalLink, Megaphone } from 'lucide-react'
import { usePublicSettings } from '../../api/queries'

// Optional commercial ad, shown only when the admin enables it in platform settings.
export default function CommercialAd() {
  const { data } = usePublicSettings()
  const settings = data?.settings || {}
  const enabled = settings.commercial_ad_enabled === true || settings.commercial_ad_enabled === '1'
  const text = (settings.commercial_ad_text || '').trim()
  const url = (settings.commercial_ad_url || '').trim()

  if (!enabled || !text) return null

  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center bg-band text-lime">
        <Megaphone className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-start">
        <span className="block text-xs font-bold text-muted">إعلان</span>
        <span className="block truncate text-base font-black text-ink dark:text-on-ink">{text}</span>
      </span>
      {url && <ExternalLink className="size-4 shrink-0 text-muted" aria-hidden="true" />}
    </>
  )

  return (
    <aside aria-label="إعلان" className="mx-auto w-full max-w-[1400px] px-5 py-6 sm:px-8">
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="flex min-h-16 items-center gap-4 border border-line p-4 transition-colors duration-300 hover:bg-lime/15 focus-visible:outline-2 focus-visible:outline-lime"
        >
          {body}
        </a>
      ) : (
        <div className="flex min-h-16 items-center gap-4 border border-line p-4">{body}</div>
      )}
    </aside>
  )
}
