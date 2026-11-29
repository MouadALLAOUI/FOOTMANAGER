import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../../../api/client'
import { Card, Toggle } from '../../../components/admin/ui'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import { appConfirm } from '../../../components/ui/AppConfirm'

// Turns the subscriptions system on or off. While it is off, every feature is free for everyone.
export default function SubscriptionSwitch({ enabled, onChanged }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)

  const handleToggle = async (next) => {
    const message = next
      ? 'تفعيل الاشتراكات يطبّق الباقات والحدود على الجميع. هل تريد المتابعة؟'
      : 'إيقاف الاشتراكات يجعل كل المميزات متاحة مجاناً للجميع. هل تريد المتابعة؟'
    if (!(await appConfirm(message))) return

    setBusy(true)
    try {
      const res = await api.put('/admin/settings', {
        settings: [{ key: 'subscriptions_enabled', value: next }],
      })
      toast.success(res.data?.message || 'تم حفظ الإعداد.')
      onChanged?.()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-black text-slate-900">نظام الاشتراكات</h3>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              enabled ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {enabled ? 'مفعّل: الباقات والحدود تُطبّق' : 'متوقف: كل شيء مجاني'}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          عند الإيقاف لا تُفرض حدود الباقات، ولا يظهر للزوار أي سعر أو زر اشتراك. أعده إلى التفعيل بعد ضبط الأسعار والمميزات.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-bold text-slate-600">{enabled ? 'مفعّل' : 'متوقف'}</span>
        <Toggle checked={Boolean(enabled)} onChange={handleToggle} disabled={busy} label="تفعيل نظام الاشتراكات" />
      </div>
    </Card>
  )
}
