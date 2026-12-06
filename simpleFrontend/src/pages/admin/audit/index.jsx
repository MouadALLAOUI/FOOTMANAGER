import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import DataTable from '../../../components/admin/DataTable'
import { PageHeader, Avatar, Badge } from '../../../components/admin/ui'

const METHOD_TONE = { POST: 'green', PUT: 'blue', PATCH: 'blue', DELETE: 'red' }

// "ManagerApprovalController::approve" → "ManagerApproval · approve"; settings changes say which key.
function actionLabel(log, t) {
  if (log.action === 'setting.changed') return t('admin.audit.settingChanged', { key: log.after?.key ?? '' })
  const [cls, method] = String(log.action).split('::')
  return method ? `${cls.replace(/Controller$/, '')} · ${method}` : log.action
}

function valueText(v) {
  if (v === true) return 'ON'
  if (v === false) return 'OFF'
  if (v === null || v === undefined || v === '') return '—'
  return typeof v === 'object' ? JSON.stringify(v) : String(v)
}

export default function AuditLog() {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)

  const { data, loading } = useApi(
    () => api.get('/admin/audit-logs', { params: { search, action, page } }).then((r) => r.data),
    [search, action, page],
  )

  const rows = data?.data || []

  const columns = [
    {
      key: 'action',
      label: t('admin.audit.action'),
      render: (log) => (
        <div className="flex items-center gap-2">
          <Badge tone={METHOD_TONE[log.method] || 'slate'} className="!text-[10px]">{log.method || '—'}</Badge>
          <span className="text-sm font-bold text-slate-900">{actionLabel(log, t)}</span>
        </div>
      ),
    },
    {
      key: 'actor',
      label: t('dash.actor'),
      render: (log) =>
        log.actor ? (
          <div className="flex items-center gap-2">
            <Avatar name={log.actor.name} className="size-8 text-xs" />
            <span className="text-[13px] font-semibold text-slate-700">{log.actor.name}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">{t('dash.system')}</span>
        ),
    },
    {
      key: 'subject',
      label: t('admin.audit.target'),
      render: (log) =>
        log.action === 'setting.changed' ? (
          <span className="text-[13px] font-semibold text-slate-700">
            {valueText(log.before?.value)} ← {valueText(log.after?.value)}
          </span>
        ) : log.subject_id ? (
          <span className="text-[13px] text-slate-600">{log.subject_type} #{log.subject_id}</span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'created_at',
      label: t('dash.time'),
      className: 'text-end',
      render: (log) => (
        <span className="text-[13px] text-slate-500" title={log.ip || ''}>
          {log.created_at
            ? new Date(log.created_at).toLocaleString(i18n.language === 'ar' ? 'ar-MA' : i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
            : '—'}
        </span>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('admin.audit.title')}
        subtitle={t('admin.audit.subtitle')}
        actions={
          <select
            value={action}
            onChange={(e) => { setAction(e.target.value); setPage(1) }}
            aria-label={t('admin.audit.action')}
            className="h-11 cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none focus:border-green-500/60 focus:ring-4 focus:ring-green-500/10"
          >
            <option value="">{t('admin.audit.allActions')}</option>
            <option value="setting.changed">{t('admin.audit.onlySettings')}</option>
            <option value="Approval">{t('admin.audit.onlyApprovals')}</option>
            <option value="SubAdmin">{t('admin.audit.onlySubAdmins')}</option>
            <option value="Plan">{t('admin.audit.onlyPlans')}</option>
          </select>
        }
      />

      <DataTable
        rows={rows}
        loading={loading}
        columns={columns}
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1) }}
        searchPlaceholder={t('dash.searchByActorNameOrEmail')}
        onRowClick={() => {}}
        page={data?.current_page || 1}
        lastPage={data?.last_page || 1}
        total={data?.total || 0}
        perPage={data?.per_page || 30}
        onPageChange={setPage}
        emptyTitle={t('admin.audit.emptyTitle')}
        emptyDescription={t('admin.audit.emptyDescription')}
      />
    </div>
  )
}
