import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Ban, CheckCircle2, CircleStop, Download, Pause, Pencil, Play, Plus, Send, XCircle } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { usePermission } from '../../../context/AuthContext'
import DataTable from '../../../components/admin/DataTable'
import { PageHeader, Button, Badge, Field, Input, Select } from '../../../components/admin/ui'
import { Modal } from '../../../components/dashboard/ui'
import { ConfirmDialog, useConfirm } from '../../../components/ui/ConfirmDialog'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import SectionError from '../../../components/errors/SectionError'

const STATES = ['pending_review', 'active', 'scheduled', 'draft', 'paused', 'rejected', 'completed', 'cancelled']
const TONES = { draft: 'slate', pending_review: 'amber', approved: 'green', scheduled: 'sky', active: 'green', paused: 'violet', rejected: 'red', completed: 'slate', cancelled: 'slate' }
const EMPTY = { advertiser_id: '', placement_id: '', title: '', creative_alt: '', target_url: '', starts_at: '', ends_at: '', city: '', agreed_price: '', frequency_cap: '', notes: '' }

// Campaign times are Casablanca wall time (the server reads the inputs that way), whatever the admin's own clock.
const TZ = 'Africa/Casablanca'

/** "YYYY-MM-DDTHH:mm" in Casablanca time, for datetime-local inputs. */
const toLocalInput = (v) => {
  if (!v) return ''
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(v))
      .map((x) => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
const ratio = (r) => (r && /^\d+:\d+$/.test(r) ? r.replace(':', ' / ') : '4 / 1')

/** How the ad sits in its slot, labelled as an ad (spec §8). */
function CreativePreview({ src, alt, aspect, label, width }) {
  return (
    <figure className="min-w-0" style={{ width }}>
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100" style={{ aspectRatio: ratio(aspect) }}>
        {src ? <img src={src} alt={alt || ''} className="size-full object-cover" /> : null}
        <span className="absolute start-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white">{label}</span>
      </div>
    </figure>
  )
}

/** Ad campaigns (spec §3.3). Approval is a separate permission; nothing is shown publicly while ads are off. */
export default function Campaigns() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const canManage = can('ads.manage')
  const canReview = can('ads.review')
  const confirm = useConfirm()

  const [state, setState] = useState('pending_review')
  const [search, setSearch] = useState('')
  const [advertiserId, setAdvertiserId] = useState('')
  const [placementId, setPlacementId] = useState('')
  const [page, setPage] = useState(1)

  const params = useMemo(() => {
    const p = { page }
    if (state !== 'all') p.state = state
    if (search) p.search = search
    if (advertiserId) p.advertiser_id = advertiserId
    if (placementId) p.placement_id = placementId
    return p
  }, [state, page, search, advertiserId, placementId])

  const { data, loading, errorState, refetch } = useApi(
    () => api.get('/admin/campaigns', { params }).then((r) => r.data),
    [params],
    { keepPrevious: true },
  )
  const advertisers = data?.advertisers || []
  const placements = data?.placements || []

  const { data: citiesData } = useApi(
    () => api.get('/cities/select', { params: { active_only: true } }).then((r) => r.data?.cities ?? r.data?.data ?? r.data),
    [],
  )
  const cities = Array.isArray(citiesData) ? citiesData : []
  const cityLabel = (name) => {
    if (!name) return t('admin.campaigns.allCities')
    const c = cities.find((x) => x.name === name)
    return c ? (i18n.language === 'ar' ? c.name_ar || c.name : c.name) : name
  }

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [creative, setCreative] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const [detailId, setDetailId] = useState(null)
  const { data: detail, loading: detailLoading, refetch: refetchDetail } = useApi(
    () => api.get(`/admin/campaigns/${detailId}`).then((r) => r.data),
    [detailId],
    { enabled: Boolean(detailId) },
  )

  // Views and clicks only exist once a campaign has been live.
  const reportable = ['approved', 'paused', 'completed'].includes(detail?.data?.status)
  const { data: report } = useApi(
    () => api.get(`/admin/campaigns/${detailId}/report`).then((r) => r.data?.data),
    [detailId, reportable],
    { enabled: Boolean(detailId) && reportable },
  )

  const exportReport = async () => {
    try {
      // Through the api client so the sign-in header goes with it.
      const res = await api.get(`/admin/campaigns/${detailId}/report/export`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `campaign-${detailId}-report.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toastApiError(e, t)
    }
  }

  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')

  const fieldError = (f) => errors[f]?.[0] || null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const stateLabel = (s) => t(`admin.campaigns.states.${s}`)
  const dateFmt = (v, withTime = true) =>
    v
      ? new Date(v).toLocaleString(i18n.language === 'ar' ? 'ar-MA' : i18n.language, {
          timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
        })
      : '—'

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setCreative(null)
    setErrors({})
    setFormOpen(true)
  }

  const openEdit = (c) => {
    setEditing(c)
    setForm({
      advertiser_id: String(c.advertiser_id), placement_id: String(c.placement_id), title: c.title || '',
      creative_alt: c.creative_alt || '', target_url: c.target_url || '', starts_at: toLocalInput(c.starts_at),
      ends_at: toLocalInput(c.ends_at), city: c.city || '', agreed_price: c.agreed_price ?? '',
      frequency_cap: c.frequency_cap ?? '', notes: c.notes || '',
    })
    setCreative(null)
    setErrors({})
    setDetailId(null)
    setFormOpen(true)
  }

  const save = async () => {
    setBusy(true)
    setErrors({})
    try {
      const fd = new FormData()
      for (const [k, v] of Object.entries(form)) fd.append(k, v ?? '')
      if (creative) fd.append('creative', creative)
      let res
      if (editing) {
        fd.append('_method', 'PUT')
        res = await api.post(`/admin/campaigns/${editing.id}`, fd)
      } else {
        res = await api.post('/admin/campaigns', fd)
      }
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

  const transition = async (c, action, body) => {
    try {
      const res = await api.post(`/admin/campaigns/${c.id}/${action}`, body)
      toast.success(res.data.message)
      refetch()
      if (detailId === c.id) refetchDetail()
      return true
    } catch (e) {
      toastApiError(e, t)
      // A 409 lists what shares the slot; the details show it.
      if (e.response?.status === 409) setDetailId(c.id)
      return false
    }
  }

  const ICONS = { submit: Send, approve: CheckCircle2, pause: Pause, resume: Play, end: CircleStop, cancel: Ban }
  const ask = (c, action) =>
    confirm.run(async () => ((await transition(c, action)) ? undefined : false), {
      title: t(`admin.campaigns.confirm.${action}.title`),
      description: t(`admin.campaigns.confirm.${action}.body`, { title: c.title }),
      confirmLabel: t(`admin.campaigns.do.${action}`),
      tone: action === 'cancel' || action === 'end' ? 'danger' : 'default',
      icon: ICONS[action],
    })

  /** What can be done from each state, by permission. */
  const actionsFor = (c) => {
    const s = c.state
    const list = []
    if (canManage && ['draft', 'rejected'].includes(s)) list.push('edit')
    if (canManage && s === 'draft') list.push('submit')
    if (canReview && s === 'pending_review') list.push('approve', 'reject')
    if (canManage && ['scheduled', 'active'].includes(s)) list.push('pause')
    if (canManage && s === 'paused') list.push('resume')
    if (canManage && ['scheduled', 'active', 'paused'].includes(s)) list.push('end')
    if (canManage && ['draft', 'pending_review', 'rejected', 'scheduled', 'paused'].includes(s)) list.push('cancel')
    return list
  }

  const run = (c, a) => {
    if (a === 'edit') return openEdit(c)
    if (a === 'reject') {
      setReason('')
      return setRejecting(c)
    }
    return ask(c, a)
  }

  const rows = data?.data || []
  const counts = data?.counts || {}

  const columns = [
    {
      key: 'title',
      label: t('admin.campaigns.campaign'),
      render: (c) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
            {c.creative_thumbnail_url || c.creative_url ? <img src={c.creative_thumbnail_url || c.creative_url} alt="" className="size-full object-cover" /> : null}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{c.title}</p>
            <p className="mt-0.5 truncate text-xs text-slate-400">{c.advertiser?.name}</p>
          </div>
        </div>
      ),
    },
    { key: 'placement', label: t('admin.campaigns.placement'), render: (c) => <span className="text-[13px] text-slate-600">{c.placement?.name}</span> },
    {
      key: 'period',
      label: t('admin.campaigns.period'),
      render: (c) => <span className="text-[13px] text-slate-600">{dateFmt(c.starts_at, false)} – {dateFmt(c.ends_at, false)}</span>,
    },
    { key: 'city', label: t('admin.campaigns.city'), render: (c) => <span className="text-[13px] text-slate-600">{cityLabel(c.city)}</span> },
    { key: 'state', label: t('admin.campaigns.state'), render: (c) => <Badge tone={TONES[c.state]}>{stateLabel(c.state)}</Badge> },
  ]

  const camp = detail?.data
  const conflicts = detail?.conflicts || []
  const formPlacement = placements.find((p) => String(p.id) === String(form.placement_id))

  return (
    <div>
      <PageHeader
        title={t('admin.campaigns.title')}
        subtitle={t('admin.campaigns.subtitle')}
        actions={
          canManage && (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> {t('admin.campaigns.add')}
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-2 [&>span]:w-52">
        <Select value={advertiserId} onChange={(e) => { setAdvertiserId(e.target.value); setPage(1) }} aria-label={t('admin.campaigns.advertiser')}>
          <option value="">{t('admin.campaigns.allAdvertisers')}</option>
          {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <Select value={placementId} onChange={(e) => { setPlacementId(e.target.value); setPage(1) }} aria-label={t('admin.campaigns.placement')}>
          <option value="">{t('admin.campaigns.allPlacements')}</option>
          {placements.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      {errorState ? (
        <SectionError error={errorState} onRetry={refetch} />
      ) : (
        <DataTable
          rows={rows}
          loading={loading}
          columns={columns}
          filterTabs={STATES.map((s) => ({ value: s, label: stateLabel(s), count: counts[s] }))}
          tabValue={state}
          onTabChange={(v) => { setState(v); setPage(1) }}
          search={search}
          onSearch={(v) => { setSearch(v); setPage(1) }}
          searchPlaceholder={t('admin.campaigns.searchPlaceholder')}
          onRowClick={(c) => setDetailId(c.id)}
          page={data?.current_page || 1}
          lastPage={data?.last_page || 1}
          total={data?.total || 0}
          perPage={data?.per_page || 20}
          onPageChange={setPage}
          emptyTitle={t('admin.campaigns.emptyTitle', { state: stateLabel(state) })}
          emptyDescription={t('admin.campaigns.emptyDescription')}
        />
      )}

      {/* Add / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('admin.campaigns.editTitle', { title: editing.title }) : t('admin.campaigns.add')}
        subtitle={t('admin.campaigns.testNote')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} loading={busy} disabled={busy || !form.title.trim() || !form.advertiser_id || !form.placement_id || !form.starts_at || !form.ends_at}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label={t('admin.campaigns.titleField')} required error={fieldError('title')}>
              <Input value={form.title} onChange={set('title')} maxLength={150} />
            </Field>
          </div>
          <Field label={t('admin.campaigns.advertiser')} required error={fieldError('advertiser_id')}>
            <Select value={form.advertiser_id} onChange={set('advertiser_id')}>
              <option value="">{t('admin.ads.choose')}</option>
              {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.campaigns.placement')} required error={fieldError('placement_id')}>
            <Select value={form.placement_id} onChange={set('placement_id')}>
              <option value="">{t('admin.ads.choose')}</option>
              {placements.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.aspect_ratio || '—'})</option>)}
            </Select>
          </Field>
          <Field label={t('admin.campaigns.startsAt')} required error={fieldError('starts_at')}>
            <Input type="datetime-local" value={form.starts_at} onChange={set('starts_at')} />
          </Field>
          <Field label={t('admin.campaigns.endsAt')} required error={fieldError('ends_at')}>
            <Input type="datetime-local" value={form.ends_at} onChange={set('ends_at')} />
          </Field>
          <Field label={t('admin.campaigns.city')} error={fieldError('city')} hint={t('admin.campaigns.cityHint')}>
            <Select value={form.city} onChange={set('city')}>
              <option value="">{t('admin.campaigns.allCities')}</option>
              {cities.map((c) => <option key={c.id ?? c.name} value={c.name}>{c.name_ar || c.name}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.campaigns.targetUrl')} error={fieldError('target_url')}>
            <Input value={form.target_url} onChange={set('target_url')} dir="ltr" placeholder="https://" maxLength={255} />
          </Field>
          <Field label={t('admin.campaigns.creative')} error={fieldError('creative')} hint={formPlacement ? t('admin.campaigns.creativeHint', { ratio: formPlacement.aspect_ratio || '—' }) : t('admin.campaigns.creativeHintNone')}>
            <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setCreative(e.target.files?.[0] || null)} />
          </Field>
          <Field label={t('admin.campaigns.creativeAlt')} error={fieldError('creative_alt')}>
            <Input value={form.creative_alt} onChange={set('creative_alt')} maxLength={200} />
          </Field>
          <Field label={t('admin.campaigns.agreedPrice')} error={fieldError('agreed_price')} hint={t('admin.campaigns.priceHint')}>
            <Input type="number" min="0" step="0.01" value={form.agreed_price} onChange={set('agreed_price')} dir="ltr" />
          </Field>
          <Field label={t('admin.campaigns.frequencyCap')} error={fieldError('frequency_cap')} hint={t('admin.campaigns.frequencyCapHint')}>
            <Input type="number" min="1" max="50" value={form.frequency_cap} onChange={set('frequency_cap')} dir="ltr" />
          </Field>
          {(creative || editing?.creative_url) && (
            <div className="sm:col-span-2">
              <CreativePreview
                src={creative ? URL.createObjectURL(creative) : editing.creative_url}
                alt={form.creative_alt}
                aspect={formPlacement?.aspect_ratio}
                label={t('admin.campaigns.adLabel')}
                width="100%"
              />
            </div>
          )}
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

      {/* Details */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title={camp?.title || '…'}
        subtitle={camp ? `${camp.advertiser?.name || ''} — ${camp.placement?.name || ''}` : ''}
        size="lg"
        footer={
          camp ? (
            <div className="flex flex-wrap justify-end gap-2">
              {actionsFor(camp).map((a) => (
                <Button
                  key={a}
                  variant={['approve', 'submit', 'resume'].includes(a) ? 'primary' : 'outline'}
                  onClick={() => run(camp, a)}
                >
                  {a === 'edit' ? <Pencil className="size-4" /> : a === 'reject' ? <XCircle className="size-4" /> : (() => { const I = ICONS[a]; return <I className="size-4" /> })()}
                  {a === 'edit' ? t('admin.ads.edit') : t(`admin.campaigns.do.${a}`)}
                </Button>
              ))}
            </div>
          ) : null
        }
      >
        {detailLoading || !camp ? (
          <p className="text-sm text-slate-400">{t('common.loading')}</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={TONES[camp.state]}>{stateLabel(camp.state)}</Badge>
              {camp.is_test && <Badge tone="slate">{t('admin.campaigns.testBadge')}</Badge>}
              {camp.placement && !camp.placement.is_active && <Badge tone="amber">{t('admin.campaigns.placementOff')}</Badge>}
            </div>

            {camp.state === 'rejected' && camp.rejection_reason && (
              <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700" role="note">
                <span className="font-bold">{t('admin.campaigns.rejectionReason')}: </span>{camp.rejection_reason}
              </p>
            )}

            {conflicts.length > 0 && (
              <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800" role="alert">
                <p className="font-bold">{t('admin.campaigns.conflictsTitle', { count: camp.placement?.max_concurrent ?? 1 })}</p>
                <ul className="mt-1 space-y-0.5">
                  {conflicts.map((c) => (
                    <li key={c.id}>{c.title} — {c.advertiser?.name} ({dateFmt(c.starts_at, false)} – {dateFmt(c.ends_at, false)}, {cityLabel(c.city)})</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-sm font-black text-slate-900">{t('admin.campaigns.preview')}</h3>
              {camp.creative_url ? (
                <div className="space-y-3">
                  <div>
                    <p className="mb-1 text-xs text-slate-400">{t('admin.campaigns.onDesktop')}</p>
                    <CreativePreview src={camp.creative_url} alt={camp.creative_alt} aspect={camp.placement?.aspect_ratio} label={t('admin.campaigns.adLabel')} width="100%" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-slate-400">{t('admin.campaigns.onMobile')}</p>
                    <CreativePreview src={camp.creative_url} alt={camp.creative_alt} aspect={camp.placement?.aspect_ratio} label={t('admin.campaigns.adLabel')} width="min(300px, 100%)" />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">{t('admin.campaigns.noCreative')}</p>
              )}
            </div>

            {reportable && report && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-black text-slate-900">{t('admin.campaigns.report.title')}</h3>
                  <Button variant="outline" size="sm" onClick={exportReport}>
                    <Download className="size-4" /> {t('admin.campaigns.report.export')}
                  </Button>
                </div>
                <dl className="grid grid-cols-3 gap-3 text-center">
                  {[
                    ['impressions', report.totals.impressions],
                    ['clicks', report.totals.clicks],
                    ['ctr', `${report.totals.ctr}%`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-slate-50 p-3">
                      <dd className="text-lg font-black text-slate-900" dir="ltr">{v}</dd>
                      <dt className="text-xs text-slate-500">{t(`admin.campaigns.report.${k}`)}</dt>
                    </div>
                  ))}
                </dl>
                {report.days.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">{t('admin.campaigns.report.empty')}</p>
                ) : (
                  <table className="mt-3 w-full text-xs text-slate-600">
                    <thead>
                      <tr className="text-slate-400">
                        <th className="py-1 text-start font-semibold">{t('admin.campaigns.report.day')}</th>
                        <th className="py-1 text-end font-semibold">{t('admin.campaigns.report.impressions')}</th>
                        <th className="py-1 text-end font-semibold">{t('admin.campaigns.report.clicks')}</th>
                        <th className="py-1 text-end font-semibold">{t('admin.campaigns.report.ctr')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.days.map((d) => (
                        <tr key={d.day} className="border-t border-slate-100">
                          <td className="py-1">{dateFmt(d.day, false)}</td>
                          <td className="py-1 text-end" dir="ltr">{d.impressions}</td>
                          <td className="py-1 text-end" dir="ltr">{d.clicks}</td>
                          <td className="py-1 text-end" dir="ltr">{d.ctr}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['startsAt', dateFmt(camp.starts_at)],
                ['endsAt', dateFmt(camp.ends_at)],
                ['city', cityLabel(camp.city)],
                ['agreedPrice', camp.agreed_price != null ? `${camp.agreed_price} ${camp.currency}` : null],
                ['targetUrl', camp.target_url],
                ['frequencyCap', camp.frequency_cap],
                ['createdBy', camp.creator?.name],
                ['reviewedBy', camp.reviewer ? `${camp.reviewer.name} — ${dateFmt(camp.reviewed_at)}` : null],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-xs text-slate-400">{t(`admin.campaigns.${k}`)}</dt>
                  <dd className="break-words font-semibold text-slate-800" dir={k === 'targetUrl' ? 'ltr' : undefined}>{v || '—'}</dd>
                </div>
              ))}
            </dl>
            {camp.notes && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{camp.notes}</p>}

            <div>
              <h3 className="mb-2 text-sm font-black text-slate-900">{t('admin.ads.history')}</h3>
              {(detail.history || []).length === 0 ? (
                <p className="text-xs text-slate-400">—</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.history.map((h) => (
                    <li key={h.id} className="flex justify-between gap-3 text-xs text-slate-600">
                      <span>
                        {t(`admin.campaigns.history.${String(h.action).split(/::|\.|@/).pop()}`, h.action)} · {h.actor?.name || t('dash.system')}
                        {h.after?.reason ? ` — ${h.after.reason}` : ''}
                      </span>
                      <span className="shrink-0 text-slate-400">{dateFmt(h.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reject with a reason */}
      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title={t('admin.campaigns.rejectTitle')}
        subtitle={rejecting?.title}
        footer={
          <>
            <Button variant="outline" onClick={() => setRejecting(null)}>{t('common.cancel')}</Button>
            <Button
              variant="danger"
              loading={busy}
              disabled={busy || reason.trim().length < 3}
              onClick={async () => {
                setBusy(true)
                if (await transition(rejecting, 'reject', { reason: reason.trim() })) setRejecting(null)
                setBusy(false)
              }}
            >
              {t('admin.campaigns.do.reject')}
            </Button>
          </>
        }
      >
        <Field label={t('admin.campaigns.rejectionReason')} required hint={t('admin.campaigns.rejectHint')}>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-green-500/60 focus:ring-4 focus:ring-green-500/10"
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={confirm.close}
        onConfirm={confirm.confirm}
        title={confirm.options.title}
        description={confirm.options.description}
        confirmLabel={confirm.options.confirmLabel}
        tone={confirm.options.tone || 'danger'}
        icon={confirm.options.icon}
        loading={confirm.loading}
      />
    </div>
  )
}
