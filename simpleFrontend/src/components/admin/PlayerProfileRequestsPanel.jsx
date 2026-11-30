import { useState } from 'react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { Card, Button, Input, Badge, Skeleton } from './ui'
import { toast } from '../ui/Toast'
import { toastApiError } from '../../lib/errors'
import { useTranslation } from 'react-i18next'

const FOOT = { right: 'اليمنى', left: 'اليسرى', both: 'كلتا القدمين' }

// Profile corrections sent by players. Approve applies them to the public profile;
// the admin checks that the requester is the player before approving.
export default function PlayerProfileRequestsPanel() {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(null)
  const [reasons, setReasons] = useState({})

  const { data, loading, refetch } = useApi(() => api.get('/admin/player-profile-requests').then((r) => r.data.requests || []), [])
  const list = data || []

  const approve = async (id) => {
    setBusy(id)
    try {
      const res = await api.put(`/admin/player-profile-requests/${id}/approve`)
      toast.success(res.data?.message || 'تمت الموافقة.')
      refetch()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(null)
    }
  }

  const reject = async (id) => {
    const reason = (reasons[id] || '').trim()
    if (!reason) {
      toast.error('اكتب سبب الرفض أولاً.')
      return
    }
    setBusy(id)
    try {
      const res = await api.put(`/admin/player-profile-requests/${id}/reject`, { reason })
      toast.success(res.data?.message || 'تم الرفض.')
      refetch()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">طلبات تحديث بيانات اللاعبين</h3>
          <p className="mt-1 text-xs text-slate-500">تحقق أن صاحب الحساب هو اللاعب قبل الموافقة.</p>
        </div>
        <Badge variant={list.length ? 'warning' : 'soft'}>{list.length}</Badge>
      </div>

      {loading ? (
        <Skeleton className="h-24" />
      ) : list.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">لا توجد طلبات بانتظار المراجعة.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900">{r.player?.name}</p>
                  <p className="text-xs text-slate-500">
                    الحساب: <span className="font-bold">{r.user?.name}</span> · {r.user?.email}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-slate-400">#{r.id}</span>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-2">
                  <dt className="text-slate-400">الطول</dt>
                  <dd className="font-black text-slate-800">{r.height_cm ? `${r.height_cm} سم` : '—'}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <dt className="text-slate-400">الوزن</dt>
                  <dd className="font-black text-slate-800">{r.weight_kg ? `${r.weight_kg} كغ` : '—'}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <dt className="text-slate-400">القدم</dt>
                  <dd className="font-black text-slate-800">{FOOT[r.preferred_foot] || '—'}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <dt className="text-slate-400">الهاتف</dt>
                  <dd className="font-black text-slate-800" dir="ltr">{r.phone || '—'}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" loading={busy === r.id} onClick={() => approve(r.id)}>
                  موافقة وتحديث الملف
                </Button>
                <Input
                  className="min-w-[12rem] flex-1"
                  placeholder="سبب الرفض"
                  value={reasons[r.id] || ''}
                  onChange={(e) => setReasons((s) => ({ ...s, [r.id]: e.target.value }))}
                />
                <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => reject(r.id)}>
                  رفض
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
