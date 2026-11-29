import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../../../api/client'
import { Card, Button, Field, Input, Select, Toggle } from '../../../components/admin/ui'
import { Modal } from '../../../components/dashboard/ui'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import { appConfirm } from '../../../components/ui/AppConfirm'

const SCOPES = [
  { value: 'committee', label: 'اللجنة' },
  { value: 'manager', label: 'المسيّر' },
  { value: 'player', label: 'اللاعب' },
  { value: 'terrain_owner', label: 'مالك الملعب' },
  { value: 'shared', label: 'مشترك' },
  { value: 'platform', label: 'المنصة' },
]

const TYPES = [
  { value: 'boolean', label: 'ميزة (تفعيل أو إيقاف)' },
  { value: 'limit', label: 'حد عددي' },
]

const scopeLabel = (value) => SCOPES.find((s) => s.value === value)?.label ?? value
const typeLabel = (value) => (value === 'limit' ? 'حد عددي' : 'ميزة')

const emptyForm = { key: '', name: '', description: '', type: 'boolean', scope: 'committee', is_active: true }

// Catalog of features a plan can grant. The key and type are fixed after creation.
export default function FeatureCatalog({ features, onChanged }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setOpen(true)
  }

  const openEdit = (feature) => {
    setEditing(feature)
    setForm({
      key: feature.key,
      name: feature.name,
      description: feature.description || '',
      type: feature.type,
      scope: feature.scope,
      is_active: feature.is_active ?? true,
    })
    setOpen(true)
  }

  const patch = (values) => setForm((prev) => ({ ...prev, ...values }))

  const handleSave = async () => {
    if (!form.name.trim() || (!editing && !form.key.trim())) return
    setBusy(true)
    try {
      if (editing) {
        await api.put(`/admin/features/${editing.id}`, {
          name: form.name.trim(),
          description: form.description.trim() || null,
          scope: form.scope,
          is_active: form.is_active,
        })
        toast.success('تم تحديث الميزة.')
      } else {
        await api.post('/admin/features', {
          key: form.key.trim(),
          name: form.name.trim(),
          description: form.description.trim() || null,
          type: form.type,
          scope: form.scope,
          is_active: form.is_active,
        })
        toast.success('تمت إضافة الميزة إلى الكتالوج.')
      }
      setOpen(false)
      onChanged?.()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (feature) => {
    if (!(await appConfirm(`حذف الميزة "${feature.name}" من الكتالوج؟`))) return
    try {
      const res = await api.delete(`/admin/features/${feature.id}`)
      toast.success(res.data?.message || 'تم الحذف.')
      onChanged?.()
    } catch (e) {
      toastApiError(e, t)
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">كتالوج المميزات</h3>
          <p className="mt-1 text-xs text-slate-500">
            المميزات التي تستطيع أي باقة أن تمنحها. أضف ميزة جديدة هنا، ثم فعّلها في كل باقة من بطاقتها.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="size-4" />
          ميزة جديدة
        </Button>
      </div>

      {features.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">لا توجد مميزات بعد.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {features.map((feature) => (
            <li key={feature.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{feature.name}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {scopeLabel(feature.scope)}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {typeLabel(feature.type)}
                  </span>
                  {feature.is_active === false && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">معطّلة</span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-400">{feature.key}</div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(feature)}>
                  <Pencil className="size-3.5" />
                  تعديل
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleDelete(feature)}>
                  <Trash2 className="size-3.5" />
                  حذف
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="md"
        title={editing ? 'تعديل الميزة' : 'ميزة جديدة'}
        subtitle={editing ? editing.key : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button loading={busy} disabled={!form.name.trim() || (!editing && !form.key.trim())} onClick={handleSave}>
              حفظ
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="اسم الميزة" required>
            <Input value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="مثال: حتى 8 فرق" />
          </Field>
          <Field label="المعرف (key)" required hint={editing ? 'لا يُغيَّر بعد الإنشاء' : 'أحرف إنجليزية صغيرة وأرقام و_'}>
            <Input
              value={editing ? editing.key : form.key}
              disabled={Boolean(editing)}
              onChange={(e) => patch({ key: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
              placeholder="max_teams"
              className="font-mono"
            />
          </Field>
          <Field label="النوع" hint={editing ? 'لا يُغيَّر بعد الإنشاء' : undefined}>
            <Select value={form.type} disabled={Boolean(editing)} onChange={(e) => patch({ type: e.target.value })}>
              {TYPES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="الفئة المستفيدة">
            <Select value={form.scope} onChange={(e) => patch({ scope: e.target.value })}>
              {SCOPES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="الوصف (داخلي)">
              <Input value={form.description} onChange={(e) => patch({ description: e.target.value })} placeholder="ماذا تعني هذه الميزة للإدارة" />
            </Field>
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Toggle checked={form.is_active} onChange={(v) => patch({ is_active: v })} label="الميزة مفعّلة في الكتالوج" />
            <span className="text-xs font-bold text-slate-600">{form.is_active ? 'مفعّلة في الكتالوج' : 'معطّلة'}</span>
          </div>
        </div>
      </Modal>
    </Card>
  )
}
