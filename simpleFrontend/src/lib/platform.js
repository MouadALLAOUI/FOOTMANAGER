// The platform's WhatsApp line, used by "تسريع الموافقة" on the sign-up pages. International format, digits only.
export const PLATFORM_WHATSAPP = '212708597238'

export function whatsappLink(message) {
  return `https://wa.me/${PLATFORM_WHATSAPP}?text=${encodeURIComponent(message)}`
}
