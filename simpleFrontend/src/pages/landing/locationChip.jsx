import { useState } from 'react'
import { createPortal } from 'react-dom'
import { LocateFixed, MapPin, X } from 'lucide-react'
import api from '../../api/client'
import { detectNearestCity, setVisitorCity, useVisitorCity } from '../../lib/visitorLocation'

// Shows the visitor's city and lets them set it: by position (asked once) or from the list.
export default function LocationChip() {
  const city = useVisitorCity()
  const [open, setOpen] = useState(false)
  const [cities, setCities] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const openSheet = () => {
    setOpen(true)
    setMessage('')
    if (cities.length === 0) {
      api
        .get('/cities/select', { params: { active_only: true } })
        // The endpoint answers { cities: [...] }; keep only a real list so the sheet never maps over an object.
        .then((r) => {
          const list = r.data?.cities ?? r.data?.data ?? r.data
          setCities(Array.isArray(list) ? list : [])
        })
        .catch(() => {})
    }
  }

  const useMyPosition = async () => {
    setBusy(true)
    setMessage('')
    try {
      const found = await detectNearestCity()
      setVisitorCity({ id: found.id, name: found.name, slug: found.slug, source: 'geo' })
      setOpen(false)
    } catch (err) {
      setMessage(
        err.message === 'denied'
          ? 'لم تسمح بمشاركة موقعك. يمكنك اختيار مدينتك من القائمة.'
          : 'تعذر تحديد موقعك الآن. اختر مدينتك من القائمة.',
      )
    } finally {
      setBusy(false)
    }
  }

  const pickCity = (c) => {
    setVisitorCity({ id: c.id, name: c.name_ar || c.name, slug: c.slug, source: 'manual' })
    setOpen(false)
  }

  return (
    <div className="mx-auto mt-4 flex w-full max-w-5xl items-center justify-center px-4 sm:px-6">
      <button
        type="button"
        onClick={openSheet}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-black text-white transition-colors hover:bg-white/20 cursor-pointer"
      >
        <MapPin className="size-4 text-[#D0FF38]" aria-hidden="true" />
        {city ? (
          <span>
            بطولات ومباريات <span className="text-[#D0FF38]">{city.name}</span> · تغيير
          </span>
        ) : (
          <span>حدد مدينتك لتظهر لك البطولات القريبة منك</span>
        )}
      </button>

      {/* Rendered into <body>: inside the hero's stacking context the stats strip painted over it. */}
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="تحديد المدينة" className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center sm:items-center">
          <button type="button" aria-label="إغلاق" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60 cursor-pointer" />
          <div className="relative w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 text-ink shadow-2xl sm:rounded-3xl dark:bg-[#1B201D] dark:text-on-ink">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black">اختر مدينتك</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="grid size-10 place-items-center rounded-xl hover:bg-paper dark:hover:bg-[#252B27] cursor-pointer">
                <X className="size-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={useMyPosition}
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-lime px-4 text-sm font-black text-lime-ink disabled:opacity-60 cursor-pointer"
            >
              <LocateFixed className="size-4" aria-hidden="true" />
              {busy ? 'جارٍ تحديد موقعك…' : 'استخدم موقعي الحالي'}
            </button>
            <p className="text-[11px] font-semibold text-muted dark:text-[#B2B9B3]">
              نستخدم موقعك مرة واحدة لاختيار أقرب مدينة، ولا نحفظ إحداثياتك.
            </p>
            {message && <p className="text-xs font-bold text-rose-600">{message}</p>}

            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {cities.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickCity(c)}
                  className={`min-h-11 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    city?.id === c.id ? 'border-lime bg-lime/20' : 'border-line dark:border-[#303832] hover:bg-paper dark:hover:bg-[#252B27]'
                  }`}
                >
                  {c.name_ar || c.name}
                </button>
              ))}
            </div>

            {city && (
              <button
                type="button"
                onClick={() => {
                  setVisitorCity(null)
                  setOpen(false)
                }}
                className="min-h-11 w-full text-xs font-bold text-muted underline underline-offset-4 cursor-pointer"
              >
                عرض كل المدن
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
