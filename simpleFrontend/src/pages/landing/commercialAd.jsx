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
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-lime text-lime-ink">
        <Megaphone className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-start">
        <span className="block text-[10px] font-bold text-muted dark:text-[#B2B9B3]">إعلان</span>
        <span className="block truncate text-sm font-black text-ink dark:text-on-ink">{text}</span>
      </span>
      {url && <ExternalLink className="size-4 shrink-0 text-muted dark:text-[#B2B9B3]" aria-hidden="true" />}
    </>
  )

  return (
    <aside aria-label="إعلان" className="mx-auto w-full max-w-5xl px-4 sm:px-6">
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-3 transition-colors hover:bg-paper dark:hover:bg-[#252B27]"
        >
          {body}
        </a>
      ) : (
        <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-3">{body}</div>
      )}
    </aside>
  )
}
