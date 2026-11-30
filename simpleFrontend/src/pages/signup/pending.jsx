import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Clock, Zap } from 'lucide-react'
import { whatsappLink } from '../../lib/platform'

// Shown after a request is sent. The account waits for admin approval; nothing is logged in yet.
export default function SignupPending({ role, label, request }) {
  const [copied, setCopied] = useState(false)
  const requestNo = request.id ? `#${request.id}` : ''

  const message =
    `السلام عليكم، أود تسريع مراجعة طلب تسجيلي كـ«${label}».\n` +
    `الاسم: ${request.name || ''}\n` +
    `الهاتف: ${request.phone || ''}\n` +
    `رقم الطلب: ${requestNo}`

  const accelerate = () => {
    window.open(whatsappLink(message), '_blank', 'noopener,noreferrer')
  }

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(requestNo)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard not available: the number is still on screen */
    }
  }

  return (
    <main className="min-h-[100dvh] bg-paper text-ink dark:text-on-ink" dir="rtl" lang="ar">
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-8 px-5 pb-20 pt-28 sm:px-8 lg:pt-36">
        <span className="inline-flex size-16 items-center justify-center bg-band text-lime">
          <Clock className="size-8" aria-hidden="true" />
        </span>

        <div>
          <h1 className="text-4xl font-black leading-tight lg:text-5xl">تم استلام طلبك</h1>
          <p className="mt-4 text-base leading-relaxed text-muted dark:text-[#B2B9B3]">
            طلبك كـ{label} قيد المراجعة. سيفعّل المشرف حسابك بعد التحقق من معلوماتك، وستصلك الإشارة عند الموافقة.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-px border border-line bg-line dark:border-[#303832] dark:bg-[#303832]">
          <div className="bg-surface p-5">
            <dt className="text-xs font-bold text-muted">رقم الطلب</dt>
            <dd className="mt-2 text-2xl font-black tabular-nums">{requestNo || '—'}</dd>
          </div>
          <div className="bg-surface p-5">
            <dt className="text-xs font-bold text-muted">الحالة</dt>
            <dd className="mt-2 inline-flex items-center gap-2 text-base font-black">
              <Clock className="size-4" aria-hidden="true" />
              قيد المراجعة
            </dd>
          </div>
        </dl>

        <div className="space-y-3 border-t-[3px] border-ink pt-6 dark:border-lime">
          <h2 className="text-xl font-black">تسريع الموافقة</h2>
          <p className="text-sm leading-relaxed text-muted dark:text-[#B2B9B3]">
            اضغط الزر لإرسال طلبك إلى فريق المنصة عبر واتساب، مع رقم طلبك جاهزاً في الرسالة.
          </p>
          <button
            type="button"
            onClick={accelerate}
            className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-3 bg-lime px-8 text-base font-black text-lime-ink transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:w-auto"
          >
            <Zap className="size-5" aria-hidden="true" />
            تسريع الموافقة عبر واتساب
          </button>
          {requestNo && (
            <button
              type="button"
              onClick={copyNumber}
              className="inline-flex h-11 cursor-pointer items-center gap-2 px-1 text-sm font-black text-ink underline-offset-4 hover:underline"
            >
              {copied ? <Check className="size-4" aria-hidden="true" /> : null}
              {copied ? 'تم نسخ رقم الطلب' : 'انسخ رقم الطلب'}
            </button>
          )}
        </div>

        <p className="text-sm text-muted dark:text-[#B2B9B3]">
          بعد الموافقة يمكنك <Link to="/login" className="font-black text-ink underline-offset-4 hover:underline dark:text-on-ink">تسجيل الدخول</Link>.
        </p>

        {role === 'owner' && (
          <p className="text-xs text-muted dark:text-[#B2B9B3]">صور الملعب ستظهر بعد مراجعة الطلب.</p>
        )}
      </div>
    </main>
  )
}
