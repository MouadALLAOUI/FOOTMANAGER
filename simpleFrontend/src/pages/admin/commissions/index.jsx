import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Plus } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { usePermission } from '../../../context/AuthContext'
import { PageHeader, Button, Badge, Card, Field, Input, Select, Toggle } from '../../../components/admin/ui'
import { Modal } from '../../../components/dashboard/ui'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import SectionError from '../../../components/errors/SectionError'

const AREAS = ['booking', 'tournament_registration', 'sponsorship']
const EMPTY = { name: '', applies_to: 'booking', kind: 'percent', value: '', cap: '', min_amount: '', effective_from: '', cities: [], exempt: '', notes: '' }
const num = (v) => (v === '' || v == null ? null : v)

/** Future commission rules and a simulator (spec §3.6). Nothing here deducts money. */
export default function Commissions() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const canManage = can('commissions.manage')

  const { data, loading, errorState, refetch } = useApi(() => api.get('/admin/commission-rules').then((r) => r.data), [])
  const rules = data?.data || []

  const { data: citiesData } = useApi(
    () => api.get('/cities/select', { params: { active_only: true } }).then((r) => r.data?.cities ?? r.data?.data ?? r.data),
    [],
  )
  const cities = Array.isArray(citiesData) ? citiesData : []

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const [sim, setSim] = useState({ rule_id: '', amount: '', city: '' })
  const [simResult, setSimResult] = useState(null)
  const [projection, setProjection] = useState({})

  const fieldError = (f) => errors[f]?.[0] || null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const money = (v, cur = 'MAD') => `${Number(v).toLocaleString(i18n.language === 'ar' ? 'ar-MA' : i18n.language, { maximumFractionDigits: 2 })} ${cur}`
  const describe = (r) => (r.kind === 'percent' ? `${Number(r.value)}%` : money(r.value, r.currency))

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setErrors({})
    setFormOpen(true)
  }
  const openEdit = (r) => {
    setEditing(r)
    setForm({
      name: r.name, applies_to: r.applies_to, kind: r.kind, value: r.value, cap: r.cap ?? '', min_amount: r.min_amount ?? '',
      effective_from: r.effective_from || '', cities: r.cities || [], exempt: (r.exempt_user_ids || []).join(', '), notes: r.notes || '',
    })
    setErrors({})
    setFormOpen(true)
  }

  const save = async () => {
    setBusy(true)
    setErrors({})
    const { exempt, ...rest } = form
    const body = {
      ...rest,
      cap: num(form.cap), min_amount: num(form.min_amount), effective_from: num(form.effective_from),
      cities: form.cities.length ? form.cities : null,
      exempt_user_ids: exempt.trim() ? exempt.split(/[,\s]+/).filter(Boolean).map(Number) : null,
    }
    try {
      const res = editing ? await api.put(`/admin/commission-rules/${editing.id}`, body) : await api.post('/admin/commission-rules', body)
      toast.success(res.data.message)
      setFormOpen(false)
      refetch()
    } catch (e) {
      if (e.response?.status === 422 && e.response.data?.errors) setErrors(e.response.data.errors)
      else toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (r) => {
    try {
      const res = await api.post(`/admin/commission-rules/${r.id}/${r.is_active ? 'deactivate' : 'activate'}`)
      toast.success(res.data.message)
      refetch()
    } catch (e) {
      toastApiError(e, t)
    }
  }

  const simulate = async () => {
    try {
      const params = { amount: sim.amount, city: sim.city || undefined, rule_id: sim.rule_id || undefined, applies_to: sim.rule_id ? undefined : 'booking' }
      const res = await api.get('/admin/commission-rules/simulate', { params })
      setSimResult(res.data.data)
    } catch (e) {
      toastApiError(e, t)
    }
  }

  const project = async (r) => {
    try {
      const res = await api.get(`/admin/commission-rules/${r.id}/projection`, { params: { days: 30 } })
      setProjection((p) => ({ ...p, [r.id]: res.data.data }))
    } catch (e) {
      toastApiError(e, t)
    }
  }

  const toggleCity = (name) =>
    setForm((f) => ({ ...f, cities: f.cities.includes(name) ? f.cities.filter((c) => c !== name) : [...f.cities, name] }))

  if (errorState) return <SectionError error={errorState} onRetry={refetch} />

  return (
    <div>
      <PageHeader
        title={t('admin.commissions.title')}
        subtitle={t('admin.commissions.subtitle')}
        actions={canManage && <Button onClick={openCreate}><Plus className="size-4" /> {t('admin.commissions.add')}</Button>}
      />

      {!data?.commissions_enabled && (
        <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800" role="note">{t('admin.commissions.off')}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {loading && rules.length === 0 && <p className="text-sm text-slate-400">{t('common.loading')}</p>}
          {!loading && rules.length === 0 && <p className="text-sm text-slate-500">{t('admin.commissions.empty')}</p>}
          {rules.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900">{r.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t(`admin.commissions.areas.${r.applies_to}`)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {canManage && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(r)} aria-label={t('admin.ads.edit')}><Pencil className="size-4" /></Button>
                      <Toggle checked={r.is_active} onChange={() => toggle(r)} label={t('admin.commissions.toggle', { name: r.name })} />
                    </>
                  )}
                  <Badge tone={r.is_active ? 'green' : 'slate'}>{r.is_active ? t('admin.commissions.active') : t('admin.commissions.inactive')}</Badge>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {[
                  ['value', describe(r)],
                  ['cap', r.cap != null ? money(r.cap, r.currency) : '—'],
                  ['minAmount', r.min_amount != null ? money(r.min_amount, r.currency) : '—'],
                  ['effectiveFrom', r.effective_from || '—'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-slate-400">{t(`admin.commissions.${k}`)}</dt>
                    <dd className="font-semibold text-slate-800" dir="ltr">{v}</dd>
                  </div>
                ))}
              </dl>
              {(r.cities?.length > 0 || r.exempt_user_ids?.length > 0) && (
                <p className="mt-2 text-xs text-slate-500">
                  {r.cities?.length > 0 && `${t('admin.commissions.citiesOnly')}: ${r.cities.join('، ')}. `}
                  {r.exempt_user_ids?.length > 0 && t('admin.commissions.exemptCount', { count: r.exempt_user_ids.length })}
                </p>
              )}
              {r.applies_to === 'booking' && (
                <div className="mt-3">
                  <Button variant="outline" size="sm" onClick={() => project(r)}>{t('admin.commissions.project')}</Button>
                  {projection[r.id] && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                      {t('admin.commissions.projectResult', {
                        days: projection[r.id].days, count: projection[r.id].bookings, eligible: projection[r.id].eligible,
                        gross: money(projection[r.id].gross), commission: money(projection[r.id].commission),
                      })}
                    </p>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>

        <Card className="h-fit p-4">
          <h2 className="text-sm font-black text-slate-900">{t('admin.commissions.simulator')}</h2>
          <p className="mt-1 text-xs text-slate-500">{t('admin.commissions.simulatorHint')}</p>
          <div className="mt-3 space-y-3">
            <Field label={t('admin.commissions.rule')}>
              <Select value={sim.rule_id} onChange={(e) => setSim((s) => ({ ...s, rule_id: e.target.value }))}>
                <option value="">{t('admin.commissions.activeBooking')}</option>
                {rules.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </Select>
            </Field>
            <Field label={t('admin.commissions.amount')}>
              <Input type="number" min="0" step="0.01" value={sim.amount} onChange={(e) => setSim((s) => ({ ...s, amount: e.target.value }))} dir="ltr" />
            </Field>
            <Field label={t('admin.campaigns.city')}>
              <Select value={sim.city} onChange={(e) => setSim((s) => ({ ...s, city: e.target.value }))}>
                <option value="">—</option>
                {cities.map((c) => <option key={c.id ?? c.name} value={c.name}>{c.name_ar || c.name}</option>)}
              </Select>
            </Field>
            <Button onClick={simulate} disabled={sim.amount === ''}>{t('admin.commissions.run')}</Button>
          </div>
          {simResult && (
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm" role="status">
              {simResult.eligible ? (
                <>
                  <p className="font-black text-slate-900">{t('admin.commissions.wouldCharge', { value: money(simResult.commission) })}</p>
                  <p className="mt-1 text-xs text-slate-600">{t('admin.commissions.net', { value: money(simResult.net) })}{simResult.cap_applied ? ` — ${t('admin.commissions.capApplied')}` : ''}</p>
                </>
              ) : (
                <p className="font-bold text-slate-700">{t(`admin.commissions.reasons.${simResult.reason}`)}</p>
              )}
              <p className="mt-2 text-xs text-slate-400">{t('admin.commissions.noDeduction')}</p>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('admin.commissions.editTitle') : t('admin.commissions.add')}
        subtitle={t('admin.commissions.formNote')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} loading={busy} disabled={busy || !form.name.trim() || form.value === ''}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.commissions.name')} required error={fieldError('name')}>
            <Input value={form.name} onChange={set('name')} maxLength={120} />
          </Field>
          <Field label={t('admin.commissions.appliesTo')} required error={fieldError('applies_to')}>
            <Select value={form.applies_to} onChange={set('applies_to')}>
              {AREAS.map((a) => <option key={a} value={a}>{t(`admin.commissions.areas.${a}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.commissions.kind')} required error={fieldError('kind')}>
            <Select value={form.kind} onChange={set('kind')}>
              <option value="percent">{t('admin.commissions.percent')}</option>
              <option value="fixed">{t('admin.commissions.fixed')}</option>
            </Select>
          </Field>
          <Field label={form.kind === 'percent' ? t('admin.commissions.valuePercent') : t('admin.commissions.valueFixed')} required error={fieldError('value')}>
            <Input type="number" min="0" step="0.01" value={form.value} onChange={set('value')} dir="ltr" />
          </Field>
          <Field label={t('admin.commissions.cap')} error={fieldError('cap')} hint={t('admin.commissions.capHint')}>
            <Input type="number" min="0" step="0.01" value={form.cap} onChange={set('cap')} dir="ltr" />
          </Field>
          <Field label={t('admin.commissions.minAmount')} error={fieldError('min_amount')} hint={t('admin.commissions.minHint')}>
            <Input type="number" min="0" step="0.01" value={form.min_amount} onChange={set('min_amount')} dir="ltr" />
          </Field>
          <Field label={t('admin.commissions.effectiveFrom')} error={fieldError('effective_from')}>
            <Input type="date" value={form.effective_from} onChange={set('effective_from')} />
          </Field>
          <Field label={t('admin.commissions.exempt')} error={fieldError('exempt_user_ids') || fieldError('exempt_user_ids.0')} hint={t('admin.commissions.exemptHint')}>
            <Input value={form.exempt} onChange={set('exempt')} dir="ltr" placeholder="12, 40" />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-1 text-sm font-semibold text-slate-700">{t('admin.commissions.citiesOnly')}</p>
            <p className="mb-2 text-xs text-slate-400">{t('admin.commissions.citiesHint')}</p>
            <div className="flex flex-wrap gap-2">
              {cities.map((c) => (
                <label key={c.id ?? c.name} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm">
                  <input type="checkbox" checked={form.cities.includes(c.name)} onChange={() => toggleCity(c.name)} />
                  {c.name_ar || c.name}
                </label>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            <Field label={t('admin.campaigns.notes')} error={fieldError('notes')}>
              <textarea
                value={form.notes}
                onChange={set('notes')}
                rows={3}
                maxLength={2000}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-green-500/60 focus:ring-4 focus:ring-green-500/10"
              />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  )
}
