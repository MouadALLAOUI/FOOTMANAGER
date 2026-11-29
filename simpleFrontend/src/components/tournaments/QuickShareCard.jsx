import { useState } from 'react'
import { Check, Copy, MessageCircle, Share2 } from 'lucide-react'
import { useToast } from '../ui/Toast'
import { SHARE_TEMPLATES, setShareTemplateId, useShareTemplateId } from '../../lib/shareCardTemplates'

// A row of one link: read-only field + copy button.
function LinkRow({ label, url, copied, onCopy }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-ink dark:text-on-ink">{label}</p>
      <div className="flex items-center gap-2">
        <input
          type="text"
          readOnly
          value={url}
          onClick={(e) => e.target.select()}
          aria-label={label}
          dir="ltr"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line dark:border-[#303832] bg-paper dark:bg-[#101211] px-3 text-xs font-semibold text-ink dark:text-on-ink outline-none select-all"
        />
        <button
          type="button"
          onClick={onCopy}
          className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-black transition-colors cursor-pointer ${
            copied
              ? 'bg-lime text-lime-ink'
              : 'border border-line dark:border-[#303832] bg-white dark:bg-[#252B27] text-ink dark:text-on-ink hover:bg-paper dark:hover:bg-[#303832]'
          }`}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
        </button>
      </div>
    </div>
  )
}

export default function QuickShareCard({
  tournament,
  type = 'join',
  className = '',
  compact = false,
}) {
  const { toast } = useToast()
  const [copiedJoin, setCopiedJoin] = useState(false)
  const [copiedTour, setCopiedTour] = useState(false)
  const templateId = useShareTemplateId()

  if (!tournament) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const slug = tournament.slug || tournament.id

  const shortJoinUrl = `${origin}/j/${slug}`
  const shortTourUrl = `${origin}/t/${slug}`

  const handleCopy = (url, isJoin = true) => {
    try {
      navigator.clipboard.writeText(url)
      if (isJoin) {
        setCopiedJoin(true)
        setTimeout(() => setCopiedJoin(false), 2200)
      } else {
        setCopiedTour(true)
        setTimeout(() => setCopiedTour(false), 2200)
      }
      toast.success('تم نسخ الرابط بنجاح!')
    } catch {
      toast.error('تعذر نسخ الرابط تلقائياً')
    }
  }

  const handleWhatsAppShare = (url, isJoin = true) => {
    const tourName = tournament.name || 'البطولة'
    let msg = ''
    if (isJoin) {
      msg = `🏆 *دعوة للانضمام إلى بطولة ${tourName}* ⚽\n\nيسر اللجنة المنظمة دعوتكم لتسجيل فريقكم والمشاركة معنا في البطولة.\n\n🔗 رابط الانضمام المباشر والسريع:\n${url}\n\nسارعوا بالتسجيل، المقاعد المتاحة محدودة! 🇲🇦\nمنصة أجي نقصرو`
    } else {
      msg = `🏆 *تابع تفاصيل وجدول مباريات بطولة ${tourName}* ⚽\n\nشاهد نتائج المباريات وترتيب الفرق والإحصائيات مباشرة على منصة أجي نقصرو:\n\n🔗 رابط البطولة المباشر:\n${url}\n\n🇲🇦 منصة أجي نقصرو`
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`
    window.open(waUrl, '_blank')
  }

  if (compact) {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <button
          type="button"
          onClick={() => handleCopy(shortJoinUrl, true)}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
            copiedJoin
              ? 'border-lime bg-lime text-lime-ink'
              : 'border-line dark:border-[#303832] bg-white dark:bg-[#252B27] text-ink dark:text-on-ink hover:bg-paper dark:hover:bg-[#303832]'
          }`}
          title="نسخ رابط الانضمام المختصر"
        >
          {copiedJoin ? <Check className="size-4" /> : <Copy className="size-4" />}
          <span>{copiedJoin ? 'تم النسخ' : 'نسخ رابط الانضمام'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleWhatsAppShare(shortJoinUrl, true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-lime dark:bg-[#D0FF38] px-3 text-xs font-black text-lime-ink transition-colors hover:brightness-105 cursor-pointer"
          title="مشاركة رابط الانضمام عبر واتساب"
        >
          <MessageCircle className="size-4" />
          <span>مشاركة عبر واتساب</span>
        </button>
      </div>
    )
  }

  return (
    <section
      aria-label="روابط المشاركة السريعة"
      className={`rounded-3xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-4 sm:p-5 shadow-2xs text-ink dark:text-on-ink ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime/25 dark:bg-[#D0FF38]/15 text-lime-ink dark:text-[#D0FF38]">
            <Share2 className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-ink dark:text-on-ink">روابط المشاركة</h3>
            <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">
              أرسل رابط التسجيل للفرق أو رابط البطولة لجمهورك.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleWhatsAppShare(shortJoinUrl, true)}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-lime dark:bg-[#D0FF38] px-4 text-sm font-black text-lime-ink transition-colors hover:brightness-105 cursor-pointer"
        >
          <MessageCircle className="size-4" />
          <span>مشاركة عبر واتساب</span>
        </button>
      </div>

      {/* Design of the shareable cards (match, summary and player cards) */}
      <div className="mt-4 space-y-2 border-t border-line dark:border-[#303832] pt-4">
        <p className="text-xs font-bold text-ink dark:text-on-ink">تصميم البطاقات القابلة للمشاركة</p>
        <div role="radiogroup" aria-label="تصميم البطاقة" className="grid gap-2 sm:grid-cols-3">
          {SHARE_TEMPLATES.map((tpl) => {
            const selected = templateId === tpl.id
            return (
              <button
                key={tpl.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setShareTemplateId(tpl.id)}
                className={`flex min-h-14 items-center gap-3 rounded-xl border p-2.5 text-start transition-colors cursor-pointer ${
                  selected ? 'border-lime bg-lime/15' : 'border-line dark:border-[#303832] bg-white dark:bg-[#252B27] hover:bg-paper dark:hover:bg-[#303832]'
                }`}
              >
                <span className="size-9 shrink-0 rounded-lg ring-1 ring-black/10" style={{ background: tpl.swatch }} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-xs font-black text-ink dark:text-on-ink">{tpl.label}</span>
                  <span className="block text-[11px] font-semibold text-muted dark:text-[#B2B9B3]">{tpl.hint}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 space-y-4 border-t border-line dark:border-[#303832] pt-4">
        <LinkRow
          label="رابط التسجيل للفرق"
          url={shortJoinUrl}
          copied={copiedJoin}
          onCopy={() => handleCopy(shortJoinUrl, true)}
        />
        {type === 'both' && (
          <LinkRow
            label="رابط صفحة البطولة العامة"
            url={shortTourUrl}
            copied={copiedTour}
            onCopy={() => handleCopy(shortTourUrl, false)}
          />
        )}
      </div>
    </section>
  )
}
