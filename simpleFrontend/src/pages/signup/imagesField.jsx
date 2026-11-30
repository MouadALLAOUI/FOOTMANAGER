import { useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { shrinkImageForUpload } from '../committee/tournaments/content/common'

const MAX_IMAGES = 10

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Stadium photos, optional. Each photo is resized in the browser and sent as a data URL.
export default function ImagesField({ value, onChange }) {
  const [busy, setBusy] = useState(false)

  const add = async (files) => {
    const room = MAX_IMAGES - value.length
    const picked = Array.from(files || []).slice(0, room)
    if (!picked.length) return
    setBusy(true)
    try {
      const urls = []
      for (const file of picked) {
        const small = await shrinkImageForUpload(file)
        urls.push(await toDataUrl(small))
      }
      onChange([...value, ...urls])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-black">صور الملعب (اختياري، حتى {MAX_IMAGES})</p>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={i} className="relative size-24 overflow-hidden border border-line dark:border-[#303832]">
            <img src={src} alt="" className="size-full object-cover" />
            <button
              type="button"
              aria-label="حذف الصورة"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute end-1 top-1 grid size-7 cursor-pointer place-items-center bg-band text-on-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
        {value.length < MAX_IMAGES && (
          <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-ink/40 text-sm font-black hover:border-lime focus-within:outline-2 focus-within:outline-lime dark:border-on-ink/40">
            <ImagePlus className="size-6" aria-hidden="true" />
            {busy ? '...' : 'أضف'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                add(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
        )}
      </div>
    </div>
  )
}
