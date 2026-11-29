import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BellOff, BellRing, Send, Smartphone, X } from 'lucide-react'
import { useWebPush } from '../../hooks/useWebPush'
import { Toggle } from '../dashboard/ui'
import { useToast } from '../ui/Toast'

/**
 * Reusable "Enable notifications" control for ANY logged-in role.
 * Handles browser permission, Web Push subscription storage, and the iOS
 * Add-to-Home-Screen requirement (web push needs the PWA installed on iOS).
 */
export default function EnablePushNotifications({ className = '' }) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { supported, permission, subscribed, busy, needsIOSHomeScreen, enable, disable, sendTest } = useWebPush()

  const toggle = async () => {
    if (permission === false) {
      toast.error('تم حظر الإشعارات من إعدادات المتصفح. يرجى إلغاء الحظر من إعدادات المتصفح.')
      return
    }
    if (subscribed) {
      await disable()
      toast.info(t('notifications.push.disabled'))
      return
    }
    const result = await enable()
    if (result?.ok) {
      toast.success(t('notifications.push.enabled'))
    } else if (result?.reason === 'denied') {
      toast.error(t('notifications.push.denied'))
    } else if (result?.reason === 'unsupported') {
      toast.error(t('notifications.push.unsupported'))
    } else if (result?.reason === 'error') {
      toast.error(`${t('notifications.push.error')} ${result?.error || ''}`)
    }
  }

  const sendTestNow = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      toast.error('لم يتم منح إذن الإشعارات في هذا المتصفح')
      return
    }
    const result = await sendTest()
    if (result?.ok) toast.success(t('notifications.push.testSent'))
    else if (result?.reason === 'not-subscribed') toast.info(t('notifications.push.testNotSubscribed'))
    else toast.error(result?.message || t('notifications.push.testFailed'))
  }

  if (!supported) return null

  return (
    <div className={`rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${className}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            {subscribed ? <BellRing className="size-4" /> : <BellOff className="size-4" />}
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{t('notifications.push.title')}</h3>
            <p className="text-[11px] font-semibold text-slate-400">{t('notifications.push.desc')}</p>
          </div>
        </div>
        <Toggle checked={subscribed} onChange={toggle} disabled={busy || permission === false} label={t('notifications.push.toggle')} />
      </div>

      {permission === false && (
        <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800">
          تم حظر الإشعارات في هذا المتصفح. يمكنك تفعيلها يدويًا من إعدادات موقع المتصفح.
        </div>
      )}

      <div className="mt-3">
        <button
          type="button"
          onClick={sendTestNow}
          disabled={busy || !subscribed || permission === false}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="size-3.5" />
          {t('notifications.push.test')}
        </button>
      </div>

      {needsIOSHomeScreen && <IosNudge />}
    </div>
  )
}

export function IosNudge() {
  const { t } = useTranslation()
  return (
    <div className="mt-3 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600">
        <Smartphone className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-amber-800">{t('notifications.push.iosTitle')}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-700">{t('notifications.push.iosBody')}</p>
      </div>
    </div>
  )
}

export function PushEnableBanner() {
  const { t } = useTranslation()
  const { supported, permission, subscribed, busy, needsIOSHomeScreen, enable, sendTest } = useWebPush()
  const [hiddenWhenBlocked, setHiddenWhenBlocked] = useState(() => {
    try {
      return localStorage.getItem('push-blocked-hidden') === '1'
    } catch {
      return false
    }
  })
  const hideWhenBlocked = () => {
    try {
      localStorage.setItem('push-blocked-hidden', '1')
    } catch {
      /* storage unavailable: hide for this visit only */
    }
    setHiddenWhenBlocked(true)
  }
  const { toast } = useToast()
  const [showHelp, setShowHelp] = useState(false)

  if (!supported || (permission === false && hiddenWhenBlocked)) return null

  const confirm = async () => {
    if (permission === false) {
      toast.error('تم حظر الإشعارات من إعدادات المتصفح.')
      return
    }
    const result = await enable()
    if (result?.ok) toast.success(t('notifications.push.enabled'))
    else if (result?.reason === 'denied') toast.error(t('notifications.push.denied'))
    else if (result?.reason === 'error') toast.error(`${t('notifications.push.error')} ${result?.error || ''}`)
    else if (result?.ok === false && !result?.reason) toast.info(t('notifications.push.enableToTest'))
  }

  const sendTestNow = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      toast.error('لم يتم منح إذن الإشعارات في هذا المتصفح')
      return
    }
    const result = await sendTest()
    if (result?.ok) toast.success(t('notifications.push.testSent'))
    else if (result?.reason === 'not-subscribed') toast.info(t('notifications.push.testNotSubscribed'))
    else toast.error(result?.message || t('notifications.push.testFailed'))
  }

  const primary = permission === false
    ? {
        label: 'الإشعارات محظورة',
        onClick: () => toast.error('يرجى تفعيل الإشعارات من إعدادات المتصفح'),
        cls: 'bg-rose-600 hover:bg-rose-700',
        icon: BellOff,
      }
    : subscribed
    ? {
        label: t('notifications.push.test'),
        onClick: sendTestNow,
        cls: 'bg-slate-900 hover:bg-slate-800',
        icon: Send,
      }
    : {
        label: t('notifications.push.enable'),
        onClick: confirm,
        cls: 'bg-lime hover:opacity-90',
        textCls: 'text-ink',
        icon: BellRing,
      }

  const blocked = permission === false
  const title = blocked
    ? 'إشعارات المتصفح محظورة'
    : subscribed
      ? t('notifications.push.title')
      : t('notifications.push.nudgeTitle')

  return (
    <div
      role="status"
      className={`mb-3 rounded-xl border px-3 py-2 ${
        blocked ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${
            blocked ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
          }`}
        >
          {blocked ? <BellOff className="size-4" /> : <BellRing className="size-4" />}
        </span>

        <p className="min-w-0 flex-1 truncate text-xs font-extrabold">{title}</p>

        {blocked ? (
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            aria-expanded={showHelp}
            className="h-9 shrink-0 rounded-lg px-2 text-xs font-bold text-rose-700 underline underline-offset-4"
          >
            {showHelp ? 'إخفاء الشرح' : 'كيف أفعّلها؟'}
          </button>
        ) : (
          <button
            type="button"
            onClick={primary.onClick}
            disabled={busy}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm transition-colors disabled:opacity-50 ${primary.textCls || 'text-white'} ${primary.cls}`}
          >
            <primary.icon className="size-3.5" />
            {primary.label}
          </button>
        )}

        {blocked && (
          <button
            type="button"
            onClick={hideWhenBlocked}
            aria-label="إخفاء هذا التنبيه"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-rose-700 transition-colors hover:bg-rose-100"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {blocked && showHelp && (
        <p className="mt-2 text-[11px] leading-snug text-rose-700">
          قمت بحظر الإشعارات مسبقاً في هذا المتصفح. يمكنك فك الحظر من إعدادات الموقع في شريط العنوان.
        </p>
      )}
      {needsIOSHomeScreen && <div className="mt-2"><IosNudge /></div>}
    </div>
  )
}
