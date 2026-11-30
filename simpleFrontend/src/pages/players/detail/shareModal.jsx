import { useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Download, Loader2, Share2, X } from 'lucide-react'
import { renderCardToBlob } from '../../../lib/cardExportUtils'
import { useShareTemplateId } from '../../../lib/shareCardTemplates'
import { playerPath } from '../../../lib/playerPath'
import { toast } from '../../../components/ui/Toast/toastStore'
import { PitchCard, PaperCard, TicketCard, CARD_VARIANTS } from './shareCardVariants'

const DESIGNS = { pitch: PitchCard, paper: PaperCard, ticket: TicketCard }

// Every design is laid out on this fixed canvas (9:16) and scaled to fit the sheet,
// so the text and spacing never change with the screen size.
const DESIGN_W = 360
const DESIGN_H = 640

const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function PlayerShareModal({ isOpen, onClose, player, stats }) {
  const cardRef = useRef(null)
  const templateId = useShareTemplateId()
  const [design, setDesign] = useState('pitch')
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [imgError, setImgError] = useState(false)
  const frameRef = useRef(null)
  const [scale, setScale] = useState(0.8)

  useEffect(() => {
    if (!isOpen) return undefined
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  // Scale the fixed canvas to the width the frame actually gets.
  useEffect(() => {
    const el = frameRef.current
    if (!isOpen || !el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => setScale(el.clientWidth / DESIGN_W))
    observer.observe(el)
    return () => observer.disconnect()
  }, [isOpen])

  if (!isOpen || !player) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ajin9essro.com'
  const host = typeof window !== 'undefined' ? window.location.host : 'ajin9essro.com'
  const path = playerPath(player)
  const profileUrl = `${origin}${path}`
  const fileBase = `aji-player-${player.id}`
  const hasPhoto = Boolean(player.avatar_url) && !imgError
  const Design = DESIGNS[design]

  // Export the unscaled canvas: drop the display scale while capturing, then restore it.
  const generateCardBlob = async () => {
    const el = cardRef.current
    if (!el) return null
    const previous = el.style.transform
    el.style.transform = 'none'
    try {
      return await renderCardToBlob(el, { pixelRatio: 3, backgroundColor: '#0B1220' })
    } finally {
      el.style.transform = previous
    }
  }

  const handleShare = async () => {
    if (generating) return
    setGenerating(true)
    try {
      const blob = await generateCardBlob()
      if (!blob) throw new Error('فشل توليد صورة البطاقة')
      const file = new File([blob], `${fileBase}.png`, { type: 'image/png' })

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({
          title: `بطاقة اللاعب ${player.name} — أجي نقصرو`,
          text: `شاهد بطاقة وإحصائيات اللاعب ${player.name} على منصة أجي نقصرو`,
          url: profileUrl,
          files: [file],
        })
        toast.success('تمت مشاركة البطاقة بنجاح')
      } else {
        downloadBlob(blob, `${fileBase}.png`)
        await navigator.clipboard.writeText(profileUrl)
        toast.success('تم تنزيل بطاقة اللاعب ونسخ الرابط')
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        toast.error('تعذرت المشاركة المباشرة. يمكنك تنزيل الصورة أو نسخ الرابط.')
      }
    } finally {
      setGenerating(false)
    }
  }

  const handleDownload = async () => {
    if (generating) return
    setGenerating(true)
    try {
      const blob = await generateCardBlob()
      if (!blob) throw new Error('فشل توليد الصورة')
      downloadBlob(blob, `${fileBase}.png`)
      toast.success('تم تنزيل صورة البطاقة بنجاح')
    } catch {
      toast.error('حدث خطأ أثناء تنزيل الصورة')
    } finally {
      setGenerating(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl)
      setCopied(true)
      toast.success('تم نسخ رابط الملف الشخصي')
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error('تعذر نسخ الرابط')
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-share-modal-title"
      className="fixed inset-0 z-[var(--z-modal)] flex select-none flex-col items-center justify-center overflow-hidden p-2 sm:p-4"
    >
      <div className="fixed inset-0 z-[var(--z-overlay)] bg-slate-950/80 backdrop-blur-md" onClick={onClose} aria-hidden="true" />

      <div className="relative z-[var(--z-modal)] flex max-h-[calc(100dvh-16px)] w-full max-w-sm flex-col items-center overflow-y-auto rounded-3xl border border-slate-800 bg-[#0A101D] p-3 text-white shadow-2xl sm:max-w-md sm:p-5">
        <div className="mb-2 flex w-full shrink-0 items-center justify-between border-b border-slate-800/80 pb-2.5">
          <h3 id="player-share-modal-title" className="text-sm font-black text-white">
            بطاقة اللاعب
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 min-h-[44px] min-w-[44px] cursor-pointer place-items-center rounded-xl text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="إغلاق"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Design choice */}
        <div role="radiogroup" aria-label="شكل البطاقة" className="mb-3 grid w-full grid-cols-3 gap-1.5">
          {CARD_VARIANTS.map((v) => {
            const active = design === v.id
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setDesign(v.id)}
                className={`min-h-11 cursor-pointer rounded-xl px-2 text-xs font-black transition-colors ${
                  active ? 'bg-lime text-lime-ink' : 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {v.label}
              </button>
            )
          })}
        </div>

        {/* The card: this frame is what gets exported */}
        <div className="flex w-full items-center justify-center">
          <div
            ref={frameRef}
            style={{
              width: 'clamp(180px, calc((100dvh - 330px) * 0.5625), min(300px, 70vw))',
              aspectRatio: '9 / 16',
            }}
            className="relative w-full overflow-hidden rounded-3xl shadow-2xl ring-1 ring-slate-800"
          >
          <div
            ref={cardRef}
            data-theme={templateId}
            style={{
              width: DESIGN_W,
              height: DESIGN_H,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="share-card absolute left-0 top-0 overflow-hidden"
          >
            <Design
              player={player}
              stats={stats}
              host={host}
              path={path}
              hasPhoto={hasPhoto}
              onImgError={() => setImgError(true)}
            />
          </div>
          </div>
        </div>

        <div className="mt-3 w-full shrink-0 space-y-1.5">
          <button
            type="button"
            onClick={handleShare}
            disabled={generating}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-lime py-2.5 px-4 text-sm font-black text-lime-ink transition-[transform,filter] hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>جارٍ تجهيز البطاقة</span>
              </>
            ) : (
              <>
                <Share2 className="size-4" />
                <span>مشاركة</span>
              </>
            )}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={generating}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              <Download className="size-3.5" />
              <span>تنزيل (PNG)</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
