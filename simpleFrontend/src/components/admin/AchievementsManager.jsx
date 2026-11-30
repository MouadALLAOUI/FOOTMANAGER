import { useState } from 'react'
import { Eye, EyeOff, ImagePlus, Save, Trash2, Trophy } from 'lucide-react'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { Button, Card, Input, Skeleton } from './ui'
import { useToast } from '../ui/Toast'
import { appConfirm } from '../ui/AppConfirm'
import { shrinkImageForUpload } from '../../pages/committee/tournaments/content/common'

const emptyForm = { title: '', description: '', achieved_on: '', image: null, preview: null }

// Achievements shown in the home slider: certificates and photos with their dates.
export default function AchievementsManager() {
  const { toast } = useToast()
  const { data, loading, refetch } = useApi(() => api.get('/admin/achievements').then((r) => r.data.data), [])
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const items = data || []

  const pickImage = async (file) => {
    if (!file) return
    // Large phone photos are resized first: the server's upload limit is lower than the 4 MB check.
    const prepared = await shrinkImageForUpload(file)
    if (prepared.size > 4 * 1024 * 1024) {
      toast.error('حجم الصورة يجب ألا يتجاوز 4 ميجابايت')
      return
    }
    setForm((f) => ({ ...f, image: prepared, preview: URL.createObjectURL(prepared) }))
  }

  const create = async (e) => {
    e.preventDefault()
    if (!form.image || !form.title.trim()) {
      toast.error('أضف عنواناً وصورة للإنجاز')
      return
    }
    setBusy(true)
    try {
      const body = new FormData()
      body.append('title', form.title.trim())
      if (form.description.trim()) body.append('description', form.description.trim())
      if (form.achieved_on) body.append('achieved_on', form.achieved_on)
      body.append('image', form.image)
      await api.post('/admin/achievements', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('تمت إضافة الإنجاز')
      setForm(emptyForm)
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذرت إضافة الإنجاز')
    } finally {
      setBusy(false)
    }
  }

  const togglePublished = async (item) => {
    try {
      await api.post(`/admin/achievements/${item.id}`, { is_published: !item.is_published })
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر تحديث الإنجاز')
    }
  }

  const remove = async (item) => {
    if (!(await appConfirm(`حذف الإنجاز «${item.title}» نهائياً؟`))) return
    try {
      await api.delete(`/admin/achievements/${item.id}`)
      toast.success('تم حذف الإنجاز')
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.message || 'تعذر حذف الإنجاز')
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-lime">
              {form.preview ? (
                <img src={form.preview} alt="معاينة الإنجاز" className="size-full object-cover" />
              ) : (
                <>
                  <ImagePlus className="size-7" aria-hidden="true" />
                  <span className="text-xs font-bold">اختر شهادة أو صورة</span>
                </>
              )}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickImage(e.target.files?.[0])} />
            </label>
          </div>
          <div className="space-y-3">
            <Input
              label="عنوان الإنجاز"
              value={form.title}
              maxLength={120}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <Input
              label="التاريخ"
              type="date"
              value={form.achieved_on}
              onChange={(e) => setForm((f) => ({ ...f, achieved_on: e.target.value }))}
            />
            <label className="block text-xs font-bold text-slate-600">
              وصف قصير (اختياري)
              <textarea
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold text-slate-800 outline-none focus:border-lime"
              />
            </label>
            <Button type="submit" loading={busy}>
              <Save className="size-4" />
              إضافة الإنجاز
            </Button>
          </div>
        </form>
      </Card>

      {loading && !data ? (
        <Skeleton className="h-40 rounded-3xl" />
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm font-bold text-slate-500">
          لا توجد إنجازات بعد. أضف أول شهادة أو صورة لتظهر في الصفحة الرئيسية.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img src={item.image_url} alt={item.title} className="aspect-[4/3] w-full object-cover" />
              <div className="space-y-2 p-3">
                <p className="flex items-center gap-1.5 text-sm font-black text-slate-900">
                  <Trophy className="size-3.5 text-amber-500" aria-hidden="true" />
                  <span className="truncate">{item.title}</span>
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {item.achieved_on || 'بدون تاريخ'}
                  {item.is_published ? '' : ' · مخفي عن الجمهور'}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => togglePublished(item)}>
                    {item.is_published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {item.is_published ? 'إخفاء' : 'إظهار'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(item)} aria-label="حذف الإنجاز">
                    <Trash2 className="size-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
