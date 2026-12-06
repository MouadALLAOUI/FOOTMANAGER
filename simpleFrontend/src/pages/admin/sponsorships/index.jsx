import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Ban, Pencil, Plus } from 'lucide-react'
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

const STATES = ['active', 'scheduled', 'ended', 'cancelled']
const TONES = { active: 'green', scheduled: 'sky', ended: 'slate', cancelled: 'slate' }
const EMPTY = { advertiser_id: '', tournament_id: '', level: 'sponsor', starts_at: '', ends_at: '', agreed_amount: '', notes: '' }
// Same Casablanca wall time the server reads (see the campaigns page).
const TZ = 'Africa/Casablanca'
const toInput = (v) => {
  if (!v) return ''
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(v))
      .map((x) => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Sponsorship agreements: an advertiser sponsors a tournament for a period (spec §3.5). The amount is a record only. */
export default function Sponsorships() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const canManage = can('ads.manage')
  const confirm = useConfirm()

  const [state, setState] = useState('active')
  const [page, setPage] = useState(1)
  const params = useMemo(() => ({ state, page }), [state, page])
  const { data, loading, errorState, refetch } = useApi(
    () => api.get('/admin/sponsorships', { params }).then((r) => r.data),
    [params],
    { keepPrevious: true },
  )
  const advertisers = data?.advertisers || []

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [tSearch, setTSearch] = useState('')
  const [tournaments, setTournaments] = useState([])

  // Tournament picker: the admin has no tournament list, so ask the server as the admin types.
  useEffect(() => {
    if (!formOpen) return undefined
    const id = setTimeout(() => {
      api.get('/admin/sponsorships/tournaments', { params: { search: tSearch } }).then((r) => setTournaments(r.data?.data || [])).catch(() => {})
    }, 250)
    return () => clearTimeout(id)
  }, [formOpen, tSearch])

  const fieldError = (f) => errors[f]?.[0] || null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const dateFmt = (v) =>
    v ? new Date(v).toLocaleDateString(i18n.language === 'ar' ? 'ar-MA' : i18n.language, { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }) : '—'

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setErrors({})
    setTSearch('')
    setFormOpen(true)
  }
  const openEdit = (s) => {
    setEditing(s)
    setForm({
      advertiser_id: String(s.advertiser_id), tournament_id: String(s.tournament_id), level: s.level || 'sponsor',
      starts_at: toInput(s.starts_at), ends_at: toInput(s.ends_at), agreed_amount: s.agreed_amount ?? '', notes: s.notes || '',
    })
    setErrors({})
    setTSearch('')
    setFormOpen(true)
  }

  const save = async () => {
    setBusy(true)
    setErrors({})
    try {
      const res = editing
        ? await api.put(`/admin/sponsorships/${editing.id}`, form)
        : await api.post('/admin/sponsorships', form)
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

  const cancel = (s) =>
    confirm.run(
      async () => {
        try {
          const res = await api.post(`/admin/sponsorships/${s.id}/cancel`)
          toast.success(res.data.message)
          refetch()
        } catch (e) {
          toastApiError(e, t)
          return false
        }
      },
      {
        title: t('admin.sponsorships.cancelTitle'),
        description: t('admin.sponsorships.cancelBody', { name: s.advertiser?.name, tournament: s.tournament?.name }),
        confirmLabel: t('admin.sponsorships.cancel'),
        tone: 'danger',
        icon: Ban,
      },
    )

  const columns = [
    {
      key: 'advertiser',
      label: t('admin.sponsorships.advertiser'),
      render: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.advertiser?.name} src={s.advertiser?.logo_url} className="size-10 text-xs" />
          <p className="text-sm font-bold text-slate-900">{s.advertiser?.name}</p>
        </div>
      ),
    },
    { key: 'tournament', label: t('admin.sponsorships.tournament'), render: (s) => <span className="text-[13px] text-slate-600">{s.tournament?.name}</span> },
    { key: 'level', label: t('admin.sponsorships.level'), render: (s) => <Badge tone="slate">{t(`admin.sponsorships.levels.${s.level}`, s.level)}</Badge> },
    { key: 'period', label: t('admin.sponsorships.period'), render: (s) => <span className="text-[13px] text-slate-600">{dateFmt(s.starts_at)} – {dateFmt(s.ends_at)}</span> },
    {
      key: 'amount',
      label: t('admin.sponsorships.amount'),
      render: (s) => <span className="text-[13px] text-slate-600" dir="ltr">{s.agreed_amount != null ? `${s.agreed_amount} ${s.currency}` : '—'}</span>,
    },
    { key: 'state', label: t('admin.sponsorships.state'), render: (s) => <Badge tone={TONES[s.state]}>{t(`admin.sponsorships.states.${s.state}`)}</Badge> },
    {
      key: 'actions',
      label: '',
      className: 'text-end',
      render: (s) =>
        canManage && s.status !== 'cancelled' ? (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="sm" onClick={() => openEdit(s)} aria-label={t('admin.ads.edit')}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => cancel(s)} aria-label={t('admin.sponsorships.cancel')}><Ban className="size-4" /></Button>
          </div>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('admin.sponsorships.title')}
        subtitle={t('admin.sponsorships.subtitle')}
        actions={canManage && <Button onClick={openCreate}><Plus className="size-4" /> {t('admin.sponsorships.add')}</Button>}
      />

      {errorState ? (
        <SectionError error={errorState} onRetry={refetch} />
      ) : (
        <DataTable
          rows={data?.data || []}
          loading={loading}
          columns={columns}
          filterTabs={STATES.map((s) => ({ value: s, label: t(`admin.sponsorships.states.${s}`), count: data?.counts?.[s] }))}
          tabValue={state}
          onTabChange={(v) => { setState(v); setPage(1) }}
          page={data?.current_page || 1}
          lastPage={data?.last_page || 1}
          total={data?.total || 0}
          perPage={data?.per_page || 20}
          onPageChange={setPage}
          emptyTitle={t('admin.sponsorships.emptyTitle')}
          emptyDescription={t('admin.sponsorships.emptyDescription')}
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('admin.sponsorships.editTitle') : t('admin.sponsorships.add')}
        subtitle={t('admin.sponsorships.testNote')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} loading={busy} disabled={busy || !form.advertiser_id || !form.tournament_id || !form.starts_at || !form.ends_at}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.sponsorships.advertiser')} required error={fieldError('advertiser_id')}>
            <Select value={form.advertiser_id} onChange={set('advertiser_id')}>
              <option value="">{t('admin.ads.choose')}</option>
              {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.sponsorships.level')} required error={fieldError('level')}>
            <Select value={form.level} onChange={set('level')}>
              {(data?.levels || ['sponsor', 'featured_sponsor']).map((l) => <option key={l} value={l}>{t(`admin.sponsorships.levels.${l}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.sponsorships.searchTournament')}>
            <Input value={tSearch} onChange={(e) => setTSearch(e.target.value)} maxLength={100} />
          </Field>
          <Field label={t('admin.sponsorships.tournament')} required error={fieldError('tournament_id')}>
            <Select value={form.tournament_id} onChange={set('tournament_id')}>
              <option value="">{t('admin.ads.choose')}</option>
              {editing && !tournaments.some((x) => String(x.id) === form.tournament_id) && <option value={form.tournament_id}>{editing.tournament?.name}</option>}
              {tournaments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          </Field>
          <Field label={t('admin.campaigns.startsAt')} required error={fieldError('starts_at')}>
            <Input type="datetime-local" value={form.starts_at} onChange={set('starts_at')} />
          </Field>
          <Field label={t('admin.campaigns.endsAt')} required error={fieldError('ends_at')}>
            <Input type="datetime-local" value={form.ends_at} onChange={set('ends_at')} />
          </Field>
          <Field label={t('admin.sponsorships.agreedAmount')} error={fieldError('agreed_amount')} hint={t('admin.campaigns.priceHint')}>
            <Input type="number" min="0" step="0.01" value={form.agreed_amount} onChange={set('agreed_amount')} dir="ltr" />
          </Field>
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
