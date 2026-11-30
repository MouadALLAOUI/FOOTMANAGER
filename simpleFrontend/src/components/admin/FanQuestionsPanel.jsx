import { useState } from 'react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { Card, Button, Badge, Skeleton } from './ui'
import { toast } from '../ui/Toast'
import { toastApiError } from '../../lib/errors'
import { useTranslation } from 'react-i18next'

// Fans' questions waiting for review. Approved questions appear on the homepage.
export default function FanQuestionsPanel() {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(null)

  const { data, loading, refetch } = useApi(() => api.get('/admin/fan-questions').then((r) => r.data.questions || []), [])
  const list = data || []

  const act = async (id, action) => {
    setBusy(id)
    try {
      const res = await api.put(`/admin/fan-questions/${id}/${action}`)
      toast.success(res.data?.message || 'تم.')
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
          <h3 className="text-sm font-black text-slate-900">أسئلة الجمهور بانتظار النشر</h3>
          <p className="mt-1 text-xs text-slate-500">الموافقة تنشر السؤال في الصفحة الرئيسية. الرفض يخفيه.</p>
        </div>
        <Badge variant={list.length ? 'warning' : 'soft'}>{list.length}</Badge>
      </div>

      {loading ? (
        <Skeleton className="h-20" />
      ) : list.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">لا توجد أسئلة بانتظار المراجعة.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((q) => (
            <li key={q.id} className="space-y-2 rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-bold text-slate-900">{q.question}</p>
              <p className="text-xs text-slate-500">
                البطولة: <span className="font-bold">{q.tournament?.name}</span> · السائل: <span className="font-bold">{q.author?.name}</span>
              </p>
              <div className="flex gap-2">
                <Button size="sm" loading={busy === q.id} onClick={() => act(q.id, 'approve')}>
                  نشر
                </Button>
                <Button size="sm" variant="outline" disabled={busy === q.id} onClick={() => act(q.id, 'reject')}>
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
