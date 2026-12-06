import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { usePermission } from '../../../context/AuthContext'
import DataTable from '../../../components/admin/DataTable'
import { PageHeader, Button, Badge, Card } from '../../../components/admin/ui'
import { toastApiError } from '../../../lib/errors'
import SectionError from '../../../components/errors/SectionError'

const TZ = 'Africa/Casablanca'

/** Test finance dashboard (spec §3.7). Shows agreed amounts only; there are no invoices and no payments yet. */
export default function Finance() {
  const { t, i18n } = useTranslation()
  const can = usePermission()
  const [type, setType] = useState('all')
  const [page, setPage] = useState(1)

  const locale = i18n.language === 'ar' ? 'ar-MA' : i18n.language
  const money = (v, cur = 'MAD') => `${Number(v || 0).toLocaleString(locale, { maximumFractionDigits: 2 })} ${cur}`
  const dateFmt = (v) => (v ? new Date(v).toLocaleDateString(locale, { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }) : '—')

  const { data: summary, errorState, refetch } = useApi(() => api.get('/admin/finance/summary').then((r) => r.data?.data), [])
  const params = useMemo(() => ({ page, ...(type !== 'all' ? { type } : {}) }), [page, type])
  const { data: ledger, loading } = useApi(() => api.get('/admin/finance/agreements', { params }).then((r) => r.data), [params], { keepPrevious: true })

  const exportCsv = async () => {
    try {
      const res = await api.get('/admin/finance/agreements/export', { params: type !== 'all' ? { type } : {}, responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = 'finance-agreements-test.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toastApiError(e, t)
    }
  }

  const columns = [
    { key: 'type', label: t('admin.finance.type'), render: (r) => <Badge tone={r.type === 'campaign' ? 'sky' : 'violet'}>{t(`admin.finance.types.${r.type}`)}</Badge> },
    { key: 'advertiser', label: t('admin.finance.advertiser'), render: (r) => <span className="text-sm font-bold text-slate-900">{r.advertiser}</span> },
    { key: 'title', label: t('admin.finance.agreement'), render: (r) => <span className="text-[13px] text-slate-600">{r.title}</span> },
    { key: 'period', label: t('admin.sponsorships.period'), render: (r) => <span className="text-[13px] text-slate-600">{dateFmt(r.starts_at)} – {dateFmt(r.ends_at)}</span> },
    { key: 'amount', label: t('admin.finance.agreed'), render: (r) => <span className="text-[13px] font-semibold text-slate-800" dir="ltr">{r.amount != null ? money(r.amount, r.currency) : '—'}</span> },
    { key: 'test', label: t('admin.finance.data'), render: (r) => <Badge tone={r.is_test ? 'amber' : 'green'}>{r.is_test ? t('admin.finance.test') : t('admin.finance.real')}</Badge> },
  ]

  if (errorState) return <SectionError error={errorState} onRetry={refetch} />

  const block = (kind) => {
    const b = summary?.[kind]
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-black text-slate-900">{t(`admin.finance.${kind}Data`)}</h2>
          <Badge tone={kind === 'test' ? 'amber' : 'green'}>{t(`admin.finance.${kind}`)}</Badge>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
          {[['agreed', b?.agreed], ['paid', b?.paid], ['due', b?.due]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-3">
              <dd className="text-base font-black text-slate-900" dir="ltr">{money(v)}</dd>
              <dt className="text-xs text-slate-500">{t(`admin.finance.${k}`)}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-slate-500">
          {t('admin.finance.counts', { count: b?.count ?? 0 })}
          {Object.entries(b?.by_type || {}).map(([k, v]) => ` · ${t(`admin.finance.types.${k}`)}: ${money(v.agreed)}`).join('')}
        </p>
      </Card>
    )
  }

  return (
    <div>
      <PageHeader
        title={t('admin.finance.title')}
        subtitle={t('admin.finance.subtitle')}
        actions={can('finance.export') && <Button variant="outline" onClick={exportCsv}><Download className="size-4" /> {t('admin.finance.export')}</Button>}
      />

      <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800" role="note">{t('admin.finance.banner')}</p>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        {block('test')}
        {block('real')}
      </div>

      {summary?.by_advertiser?.length > 0 && (
        <Card className="mb-6 p-4">
          <h2 className="mb-2 text-sm font-black text-slate-900">{t('admin.finance.topAdvertisers')}</h2>
          <ul className="space-y-1.5">
            {summary.by_advertiser.map((a) => (
              <li key={`${a.advertiser_id}-${a.test}`} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                <span className="min-w-0 truncate">{a.advertiser} {a.test && <Badge tone="amber">{t('admin.finance.test')}</Badge>}</span>
                <span className="shrink-0 font-semibold" dir="ltr">{money(a.agreed)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <DataTable
        rows={ledger?.data || []}
        loading={loading}
        columns={columns}
        filterTabs={['all', 'campaign', 'sponsorship'].map((v) => ({ value: v, label: v === 'all' ? t('admin.finance.all') : t(`admin.finance.types.${v}`) }))}
        tabValue={type}
        onTabChange={(v) => { setType(v); setPage(1) }}
        page={ledger?.current_page || 1}
        lastPage={ledger?.last_page || 1}
        total={ledger?.total || 0}
        perPage={ledger?.per_page || 20}
        onPageChange={setPage}
        emptyTitle={t('admin.finance.emptyTitle')}
        emptyDescription={t('admin.finance.emptyDescription')}
      />
    </div>
  )
}
