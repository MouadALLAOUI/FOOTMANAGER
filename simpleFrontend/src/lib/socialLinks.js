import { usePublicSettings } from '../api/queries'

// Social links come from the platform settings the admin edits (Admin > Platform settings).
// A link that is not set is returned as '' so the UI can hide that button instead of showing a dead one.
// A saved address without a protocol ("www.example.com") would be a relative link, so add https://.
function absoluteUrl(value) {
  const v = String(value || '').trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : `https://${v.replace(/^\/+/, '')}`
}

export function socialLinksFrom(settings = {}) {
  const whatsapp = String(settings.whatsapp_number || '').replace(/\D/g, '')
  return {
    facebook: absoluteUrl(settings.facebook_url),
    instagram: absoluteUrl(settings.instagram_url),
    tiktok: absoluteUrl(settings.tiktok_url),
    youtube: absoluteUrl(settings.youtube_url),
    whatsapp: whatsapp ? `https://wa.me/${whatsapp}` : '',
  }
}

export function useSocialLinks() {
  const { data } = usePublicSettings()
  return socialLinksFrom(data?.settings || {})
}
