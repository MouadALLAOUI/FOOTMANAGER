import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { usePermission } from '../../../context/AuthContext'
import DataTable from '../../../components/admin/DataTable'
import { PageHeader, Button, Badge, Avatar, Field, Input, Select } from '../../../components/admin/ui'
import { Modal } from '../../../components/dashboard/ui'
import { ConfirmDialog, useConfirm } from '../../../components/ui/ConfirmDialog'
import { toast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import SectionError from '../../../components/errors/SectionError'

const CATEGORIES = ['sports_store', 'sports_brand', 'food', 'telecom', 'health', 'education', 'local_business', 'other']
const SCOPES = ['city', 'region', 'national']
const LINK_KEYS = ['website', 'facebook', 'instagram']
const EMPTY = { name: '', contact_name: '', phone: '', email: '', category: '', city: '', scope: 'city', notes: '', links: {} }

/** Admin-only advertiser records (spec §3.2). Contact details never leave the admin area. */
export default function Advertisers() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const canManage = can('ads.manage')
  const confirm = useConfirm()

  const [status, setStatus] = useState('active')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [page, setPage] = useState(1)

  const params = useMemo(() => {
    const p = { status, page }
    if (search) p.search = search
    if (category) p.category = category
    if (city) p.city = city
    return p
  }, [status, page, search, category, city])

  const { data, loading, errorState, refetch } = useApi(
    () => api.get('/admin/advertisers', { params }).then((r) => r.data),
    [params],
    { keepPrevious: true },
  )

  const { data: citiesData } = useApi(
    () => api.get('/cities/select', { params: { active_only: true } }).then((r) => r.data?.cities ?? r.data?.data ?? r.data),
    [],
  )
  const cities = Array.isArray(citiesData) ? citiesData : []
  // Stored by its key name ("Casablanca"); shown in the reader's language when the list has it.
  const cityLabel = (name) => {
    const c = cities.find((x) => x.name === name)
    return c ? (i18n.language === 'ar' ? c.name_ar || c.name : c.name) : name
  }

  // Form (add / edit)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [logo, setLogo] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Details
  const [detailId, setDetailId] = useState(null)
  const { data: detail, loading: detailLoading, refetch: refetchDetail } = useApi(
    () => api.get(`/admin/advertisers/${detailId}`).then((r) => r.data),
    [detailId],
    { enabled: Boolean(detailId) },
  )

  const catLabel = (c) => t(`admin.ads.categories.${c}`)
  const fieldError = (f) => errors[f]?.[0] || null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setLogo(null)
    setErrors({})
    setFormOpen(true)
  }

  const openEdit = (a) => {
    setEditing(a)
    setForm({
      name: a.name || '', contact_name: a.contact_name || '', phone: a.phone || '', email: a.email || '',
      category: a.category || '', city: a.city || '', scope: a.scope || 'city', notes: a.notes || '', links: a.links || {},
    })
    setLogo(null)
    setErrors({})
    setDetailId(null)
    setFormOpen(true)
  }

  const save = async () => {
    setBusy(true)
    setErrors({})
    try {
      const fd = new FormData()
      for (const k of ['name', 'contact_name', 'phone', 'email', 'category', 'city', 'scope', 'notes']) {
        fd.append(k, form[k] ?? '')
      }
      for (const k of LINK_KEYS) {
        if (form.links?.[k]) fd.append(`links[${k}]`, form.links[k])
      }
      if (logo) fd.append('logo', logo)
      if (editing) {
        fd.append('_method', 'PUT')
        const res = await api.post(`/admin/advertisers/${editing.id}`, fd)
        toast.success(res.data.message)
      } else {
        const res = await api.post('/admin/advertisers', fd)
        toast.success(res.data.message)
      }
      setFormOpen(false)
      refetch()
    } catch (e) {
      if (e.response?.status === 422 && e.response.data?.errors) setErrors(e.response.data.errors)
      else toastApiError(e, t)
    } finally {
      setBusy(false)
    }
  }

  const toggleArchive = (a) => {
    const archiving = a.status === 'active'
    confirm.run(
      async () => {
        try {
          const res = await api.post(`/admin/advertisers/${a.id}/${archiving ? 'archive' : 'restore'}`)
          toast.success(res.data.message)
          refetch()
          if (detailId === a.id) refetchDetail()
        } catch (e) {
          toastApiError(e, t)
          return false
        }
      },
      {
        title: archiving ? t('admin.ads.archiveTitle') : t('admin.ads.restoreTitle'),
        description: archiving ? t('admin.ads.archiveBody', { name: a.name }) : t('admin.ads.restoreBody', { name: a.name }),
        confirmLabel: archiving ? t('admin.ads.archive') : t('admin.ads.restore'),
        tone: archiving ? 'danger' : 'default',
        icon: archiving ? Archive : ArchiveRestore,
      },
    )
  }

  const rows = data?.data || []
  const counts = data?.counts || {}

  const columns = [
    {
      key: 'name',
      label: t('admin.ads.advertiser'),
      render: (a) => (
        <div className="flex items-center gap-3">
          <Avatar name={a.name} src={a.logo_url} className="size-10 text-xs" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">{a.name}</p>
            {a.contact_name && <p className="mt-0.5 truncate text-xs text-slate-400">{a.contact_name}</p>}
          </div>
        </div>
      ),
    },
    { key: 'category', label: t('admin.ads.category'), render: (a) => <Badge tone="slate">{catLabel(a.category)}</Badge> },
    {
      key: 'city',
      label: t('admin.ads.city'),
      render: (a) => <span className="text-[13px] text-slate-600">{a.city ? cityLabel(a.city) : t(`admin.ads.scopes.${a.scope}`)}</span>,
    },
    {
      key: 'status',
      label: t('admin.ads.status'),
      render: (a) => <Badge tone={a.status === 'active' ? 'green' : 'slate'}>{t(`admin.ads.statuses.${a.status}`)}</Badge>,
    },
    {
      key: 'actions',
      label: '',
      className: 'text-end',
      render: (a) =>
        canManage ? (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {a.status === 'active' && (
              <Button variant="ghost" size="sm" onClick={() => openEdit(a)} aria-label={t('admin.ads.edit')}>
                <Pencil className="size-4" />
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => toggleArchive(a)} aria-label={a.status === 'active' ? t('admin.ads.archive') : t('admin.ads.restore')}>
              {a.status === 'active' ? <Archive className="size-4" /> : <ArchiveRestore className="size-4" />}
            </Button>
          </div>
        ) : null,
    },
  ]

  const adv = detail?.data
  const dateFmt = (v) => (v ? new Date(v).toLocaleString(i18n.language === 'ar' ? 'ar-MA' : i18n.language, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')

  return (
    <div>
      <PageHeader
        title={t('admin.ads.title')}
        subtitle={t('admin.ads.subtitle')}
        actions={
          canManage && (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> {t('admin.ads.add')}
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-2 [&>span]:w-52">
        <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} aria-label={t('admin.ads.category')}>
          <option value="">{t('admin.ads.allCategories')}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
        </Select>
        <Select value={city} onChange={(e) => { setCity(e.target.value); setPage(1) }} aria-label={t('admin.ads.city')}>
          <option value="">{t('admin.ads.allCities')}</option>
          {cities.map((c) => <option key={c.id ?? c.name} value={c.name}>{c.name_ar || c.name}</option>)}
        </Select>
      </div>

      {errorState ? (
        <SectionError error={errorState} onRetry={refetch} />
      ) : (
        <DataTable
          rows={rows}
          loading={loading}
          columns={columns}
          filterTabs={[
            { value: 'active', label: t('admin.ads.statuses.active'), count: counts.active },
            { value: 'archived', label: t('admin.ads.statuses.archived'), count: counts.archived },
          ]}
          tabValue={status}
          onTabChange={(v) => { setStatus(v); setPage(1) }}
          search={search}
          onSearch={(v) => { setSearch(v); setPage(1) }}
          searchPlaceholder={t('admin.ads.searchPlaceholder')}
          onRowClick={(a) => setDetailId(a.id)}
          page={data?.current_page || 1}
          lastPage={data?.last_page || 1}
          total={data?.total || 0}
          perPage={data?.per_page || 20}
          onPageChange={setPage}
          emptyTitle={status === 'active' ? t('admin.ads.emptyTitle') : t('admin.ads.emptyArchived')}
          emptyDescription={t('admin.ads.emptyDescription')}
        />
      )}

      {/* Add / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('admin.ads.editTitle', { name: editing.name }) : t('admin.ads.add')}
        subtitle={t('admin.ads.privateNote')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} loading={busy} disabled={busy || !form.name.trim() || !form.category}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.ads.name')} required error={fieldError('name')}>
            <Input value={form.name} onChange={set('name')} maxLength={150} />
          </Field>
          <Field label={t('admin.ads.category')} required error={fieldError('category')}>
            <Select value={form.category} onChange={set('category')}>
              <option value="">{t('admin.ads.choose')}</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.ads.contactName')} error={fieldError('contact_name')}>
            <Input value={form.contact_name} onChange={set('contact_name')} maxLength={150} />
          </Field>
          <Field label={t('admin.ads.phone')} error={fieldError('phone')}>
            <Input value={form.phone} onChange={set('phone')} dir="ltr" inputMode="tel" maxLength={30} />
          </Field>
          <Field label={t('admin.ads.email')} error={fieldError('email')}>
            <Input value={form.email} onChange={set('email')} dir="ltr" type="email" maxLength={190} />
          </Field>
          <Field label={t('admin.ads.scope')} error={fieldError('scope')}>
            <Select value={form.scope} onChange={set('scope')}>
              {SCOPES.map((s) => <option key={s} value={s}>{t(`admin.ads.scopes.${s}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.ads.city')} error={fieldError('city')}>
            <Select value={form.city} onChange={set('city')}>
              <option value="">—</option>
              {cities.map((c) => <option key={c.id ?? c.name} value={c.name}>{c.name_ar || c.name}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.ads.logo')} error={fieldError('logo')} hint={t('admin.ads.logoHint')}>
            <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setLogo(e.target.files?.[0] || null)} />
          </Field>
          {LINK_KEYS.map((k) => (
            <Field key={k} label={t(`admin.ads.links.${k}`)} error={fieldError(`links.${k}`)}>
              <Input
                value={form.links?.[k] || ''}
                onChange={(e) => setForm((f) => ({ ...f, links: { ...f.links, [k]: e.target.value } }))}
                dir="ltr"
                placeholder="https://"
                maxLength={255}
              />
            </Field>
          ))}
          <div className="sm:col-span-2">
            <Field label={t('admin.ads.notes')} error={fieldError('notes')}>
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
      <Modal open={Boolean(detailId)} onClose={() => setDetailId(null)} title={adv?.name || '…'} subtitle={adv ? catLabel(adv.category) : ''} size="lg"
        footer={
          adv && canManage ? (
            <>
              <Button variant="outline" onClick={() => toggleArchive(adv)}>
                {adv.status === 'active' ? t('admin.ads.archive') : t('admin.ads.restore')}
              </Button>
              {adv.status === 'active' && <Button onClick={() => openEdit(adv)}>{t('admin.ads.edit')}</Button>}
            </>
          ) : null
        }
      >
        {detailLoading || !adv ? (
          <p className="text-sm text-slate-400">{t('common.loading')}</p>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar name={adv.name} src={adv.logo_url} className="size-14" />
              <Badge tone={adv.status === 'active' ? 'green' : 'slate'}>{t(`admin.ads.statuses.${adv.status}`)}</Badge>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['contactName', adv.contact_name],
                ['phone', adv.phone],
                ['email', adv.email],
                ['city', adv.city && cityLabel(adv.city)],
                ['scope', t(`admin.ads.scopes.${adv.scope}`)],
                ['createdBy', adv.creator?.name],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-slate-400">{t(`admin.ads.${k}`)}</dt>
                  <dd className="font-semibold text-slate-800" dir={k === 'phone' || k === 'email' ? 'ltr' : undefined}>{v || '—'}</dd>
                </div>
              ))}
            </dl>
            {adv.links && Object.keys(adv.links).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(adv.links).map(([k, url]) => (
                  <a key={k} href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm font-semibold text-green-700 underline">
                    {t(`admin.ads.links.${k}`, k)}
                  </a>
                ))}
              </div>
            )}
            {adv.notes && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{adv.notes}</p>}

            <div>
              <h3 className="mb-2 text-sm font-black text-slate-900">{t('admin.ads.campaigns')}</h3>
              {(detail.campaigns || []).length === 0 ? (
                <p className="text-xs text-slate-400">{t('admin.ads.noCampaigns')}</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.campaigns.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 text-xs text-slate-600">
                      <Link to="/admin/campaigns" className="min-w-0 truncate font-semibold text-slate-800 hover:underline">
                        {c.title} · {c.placement?.name}
                      </Link>
                      <Badge tone="slate">{t(`admin.campaigns.states.${c.status}`)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-black text-slate-900">{t('admin.ads.history')}</h3>
              {(detail.history || []).length === 0 ? (
                <p className="text-xs text-slate-400">—</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.history.map((h) => (
                    <li key={h.id} className="flex justify-between gap-3 text-xs text-slate-600">
                      <span>{t(`admin.ads.actions.${String(h.action).split(/::|\./).pop()}`, h.action)} · {h.actor?.name || t('dash.system')}</span>
                      <span className="text-slate-400">{dateFmt(h.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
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
