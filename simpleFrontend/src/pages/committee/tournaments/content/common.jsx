import { ImagePlus } from 'lucide-react'

// The server rejects or silently drops uploads above its PHP limit (2 MB here), so large
// photos are resized and re-encoded in the browser first. Small files pass through unchanged.
const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024
const MAX_SIDE_PX = 1600

export async function shrinkImageForUpload(file) {
  if (!file || !file.type.startsWith('image/') || file.type === 'image/gif' || file.size <= MAX_UPLOAD_BYTES) {
    return file
  }
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
    if (!blob) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' })
  } catch {
    return file
  }
}

export function ContentFilePicker({ file, setFile, currentUrl, label, hint, previewClass = 'size-16' }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold text-slate-600">{label}</p>
      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-3 transition-colors hover:border-green-400">
        <span className={`${previewClass} grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200`}>
          {file || currentUrl ? (
            <img src={file ? URL.createObjectURL(file) : currentUrl} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-5 text-slate-400" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-bold text-slate-700">{file ? file.name : label}</span>
          {hint && <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">{hint}</span>}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const picked = e.target.files?.[0]
            e.target.value = ''
            setFile(picked ? await shrinkImageForUpload(picked) : null)
          }}
        />
      </label>
    </div>
  )
}

export function ContentSectionHeader({ icon: Icon, title, desc, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-2xl bg-green-50 text-green-600">
          <Icon className="size-5" />
        </span>
        <div>
          <h3 className="text-sm font-black text-slate-900">{title}</h3>
          {desc && <p className="text-[11px] font-semibold text-slate-400">{desc}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}
