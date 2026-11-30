import { useState } from 'react'
import api from '../../../api/client'
import { Modal } from '../../../components/dashboard/ui'
import { toast } from '../../../components/ui/Toast/toastStore'
import { toastApiError } from '../../../lib/errors'
import { useTranslation } from 'react-i18next'

const FIELD =
  'w-full min-h-11 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink focus:border-ink focus:outline-none dark:border-[#303832] dark:bg-[#252B27] dark:text-on-ink'

// The player (or whoever owns the account) asks to correct body and contact details.
// The request is reviewed by an admin before anything changes on the public profile.
export default function ProfileRequestModal({ open, onClose, player }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ height_cm: '', weight_kg: '', preferred_foot: '', phone: '' })

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const hasAnyValue = Object.values(form).some((v) => String(v).trim() !== '')

  const submit = async () => {
    setBusy(true)
    try {
      const payload = Object.fromEntries(
        Object.entries(form)
          .filter(([, v]) => String(v).trim() !== '')
          .map(([k, v]) => [k, k === 'phone' ? v.trim() : Number(v) || v]),
      )
      const res = await api.post(`/v1/players/${player.id}/profile-requests`, payload)
      toast.success(res.data?.message || 'تم إرسال الطلب.')
      setForm({ height_cm: '', weight_kg: '', preferred_foot: '', phone: '' })
      onClose?.()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="تحديث بياناتي" subtitle="تُراجعها الإدارة بعد التحقق من هويتك">
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-muted dark:text-[#B2B9B3]">
          أدخل المعلومات الصحيحة. لن تظهر على ملفك العام إلا بعد موافقة الإدارة، وهي تتحقق من أنك صاحب هذا الملف.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">الطول (سم)</span>
            <input type="number" inputMode="numeric" min="100" max="230" className={FIELD} value={form.height_cm} onChange={set('height_cm')} placeholder="175" />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">الوزن (كغ)</span>
            <input type="number" inputMode="decimal" min="30" max="200" step="0.1" className={FIELD} value={form.weight_kg} onChange={set('weight_kg')} placeholder="70" />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">القدم المفضلة</span>
            <select className={FIELD} value={form.preferred_foot} onChange={set('preferred_foot')}>
              <option value="">لم تحدد</option>
              <option value="right">اليمنى</option>
              <option value="left">اليسرى</option>
              <option value="both">كلتا القدمين</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-muted dark:text-[#B2B9B3]">رقم الهاتف</span>
            <input type="tel" inputMode="tel" className={FIELD} value={form.phone} onChange={set('phone')} placeholder="+212 6 00 00 00 00" dir="ltr" />
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="min-h-11 cursor-pointer rounded-xl px-4 text-sm font-bold text-muted hover:bg-paper dark:text-[#B2B9B3] dark:hover:bg-[#252B27]">
            إلغاء
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy || !hasAnyValue}
            className="min-h-11 cursor-pointer rounded-xl bg-lime px-5 text-sm font-black text-lime-ink transition-[filter,opacity] hover:brightness-105 disabled:opacity-50"
          >
            {busy ? 'جارٍ الإرسال…' : `إرسال${player?.name ? ` (${player.name})` : ''}`}
          </button>
        </div>
      </div>
    </Modal>
  )
}
