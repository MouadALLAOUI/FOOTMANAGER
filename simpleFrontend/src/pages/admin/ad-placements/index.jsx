import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Pencil, PowerOff } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { usePermission } from '../../../context/AuthContext'
import { PageHeader, Button, Badge, Card, Field, Input, Select, Toggle, Skeleton } from '../../../components/admin/ui'
import { Modal } from '../../../components/dashboard/ui'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import SectionError from '../../../components/errors/SectionError'

const SURFACES = ['both', 'web', 'app']
const UNITS = ['week', 'month', 'tournament', 'agreement']
const EDITABLE = ['name', 'description', 'surface', 'page', 'aspect_ratio', 'width', 'height', 'reference_price', 'reference_price_max', 'price_unit', 'max_concurrent', 'display_rules']

/** Ad placements (spec §3.3): fixed keys, admin-editable settings and reference prices. Nothing is served while ads are OFF. */
export default function AdPlacements() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const canManage = can('ads.manage')

  const { data, loading, errorState, refetch } = useApi(() => api.get('/admin/ad-placements').then((r) => r.data), [])
  const placements = data?.data || []

  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [toggling, setToggling] = useState(null)

  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
  const money = (v) => new Intl.NumberFormat(i18n.language === 'ar' ? 'ar-MA' : i18n.language).format(v)
  const priceText = (p) => {
    if (p.reference_price == null) return t('admin.placements.noPrice')
    const range = p.reference_price_max != null ? `${money(p.reference_price)}–${money(p.reference_price_max)}` : money(p.reference_price)
    return `${range} ${t('admin.placements.mad')}${p.price_unit ? ` / ${t(`admin.placements.units.${p.price_unit}`)}` : ''}`
  }
  const fieldError = (f) => errors[f]?.[0] || null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const openEdit = (p) => {
    setEditing(p)
    setForm(Object.fromEntries(EDITABLE.map((k) => [k, p[k] ?? ''])))
    setErrors({})
  }

  const save = async () => {
    setBusy(true)
    setErrors({})
    try {
      const payload = { ...form }
      for (const k of ['width', 'height', 'reference_price', 'reference_price_max', 'max_concurrent']) payload[k] = num(payload[k])
      for (const k of ['description', 'page', 'aspect_ratio', 'price_unit', 'display_rules']) payload[k] = payload[k] || null
      if (payload.max_concurrent == null) delete payload.max_concurrent
      const res = await api.put(`/admin/ad-placements/${editing.id}`, payload)
      toast.success(res.data.message)
      setEditing(null)
      refetch()
    } catch (e) {
      if (e.response?.status === 422 && e.response.data?.errors) setErrors(e.response.data.errors)
      else toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  const toggleActive = async (p) => {
    setToggling(p.id)
    try {
      await api.put(`/admin/ad-placements/${p.id}`, { is_active: !p.is_active })
      refetch()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setToggling(null)
    }
  }

  return (
    <div>
      <PageHeader title={t('admin.placements.title')} subtitle={t('admin.placements.subtitle')} />

      {data && !data.ads_enabled && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <PowerOff className="size-5 shrink-0" aria-hidden="true" />
          <p className="flex-1 font-semibold">{t('admin.placements.adsOff')}</p>
          {can('settings.view') && (
            <Link to="/admin/settings" className="font-bold underline">{t('admin.placements.openSettings')}</Link>
          )}
        </div>
      )}

      {errorState ? (
        <SectionError error={errorState} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {placements.map((p) => (
            <Card key={p.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-900">{p.name}</h3>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-400" dir="ltr">{p.key}</p>
                </div>
                <Toggle
                  checked={p.is_active}
                  onChange={() => toggleActive(p)}
                  disabled={!canManage || toggling === p.id}
                  label={t('admin.placements.toggleLabel', { name: p.name })}
                  title={p.is_active ? t('admin.placements.active') : t('admin.placements.inactive')}
                />
              </div>

              {p.description && <p className="mt-2 text-sm text-slate-600">{p.description}</p>}

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone="slate">{t(`admin.placements.surfaces.${p.surface}`)}</Badge>
                {p.page && <Badge tone="slate">{p.page}</Badge>}
                {p.width && p.height && <Badge tone="slate"><span dir="ltr">{p.width}×{p.height}{p.aspect_ratio ? ` · ${p.aspect_ratio}` : ''}</span></Badge>}
                <Badge tone="slate">{t('admin.placements.concurrent', { count: p.max_concurrent })}</Badge>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div>
                  <p className="text-sm font-black text-slate-900">{priceText(p)}</p>
                  {p.reference_price != null && <p className="text-[11px] text-amber-700">{t('admin.placements.testPrice')}</p>}
                </div>
                {canManage && (
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                    <Pencil className="size-4" /> {t('admin.ads.edit')}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.name || ''}
        subtitle={editing?.key}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button onClick={save} loading={busy} disabled={busy || !String(form.name || '').trim()}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.placements.name')} required error={fieldError('name')}>
            <Input value={form.name || ''} onChange={set('name')} maxLength={120} />
          </Field>
          <Field label={t('admin.placements.surface')} error={fieldError('surface')}>
            <Select value={form.surface || 'both'} onChange={set('surface')}>
              {SURFACES.map((s) => <option key={s} value={s}>{t(`admin.placements.surfaces.${s}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.placements.page')} error={fieldError('page')}>
            <Input value={form.page || ''} onChange={set('page')} maxLength={120} />
          </Field>
          <Field label={t('admin.placements.aspect')} error={fieldError('aspect_ratio')} hint="16:9">
            <Input value={form.aspect_ratio || ''} onChange={set('aspect_ratio')} dir="ltr" maxLength={10} />
          </Field>
          <Field label={t('admin.placements.width')} error={fieldError('width')}>
            <Input type="number" min={50} value={form.width ?? ''} onChange={set('width')} dir="ltr" />
          </Field>
          <Field label={t('admin.placements.height')} error={fieldError('height')}>
            <Input type="number" min={50} value={form.height ?? ''} onChange={set('height')} dir="ltr" />
          </Field>
          <Field label={t('admin.placements.price')} error={fieldError('reference_price')} hint={t('admin.placements.testPrice')}>
            <Input type="number" min={0} step="1" value={form.reference_price ?? ''} onChange={set('reference_price')} dir="ltr" />
          </Field>
          <Field label={t('admin.placements.priceMax')} error={fieldError('reference_price_max')}>
            <Input type="number" min={0} step="1" value={form.reference_price_max ?? ''} onChange={set('reference_price_max')} dir="ltr" />
          </Field>
          <Field label={t('admin.placements.unit')} error={fieldError('price_unit')}>
            <Select value={form.price_unit || ''} onChange={set('price_unit')}>
              <option value="">—</option>
              {UNITS.map((u) => <option key={u} value={u}>{t(`admin.placements.units.${u}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.placements.maxConcurrent')} error={fieldError('max_concurrent')} hint={t('admin.placements.maxConcurrentHint')}>
            <Input type="number" min={1} max={20} value={form.max_concurrent ?? ''} onChange={set('max_concurrent')} dir="ltr" />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('admin.placements.description')} error={fieldError('description')}>
              <textarea value={form.description || ''} onChange={set('description')} rows={2} maxLength={1000}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-green-500/60 focus:ring-4 focus:ring-green-500/10" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={t('admin.placements.rules')} error={fieldError('display_rules')}>
              <textarea value={form.display_rules || ''} onChange={set('display_rules')} rows={2} maxLength={1000}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-green-500/60 focus:ring-4 focus:ring-green-500/10" />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  )
}
