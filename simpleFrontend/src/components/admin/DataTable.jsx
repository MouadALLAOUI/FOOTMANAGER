import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Inbox } from 'lucide-react'
import { cn, Button, EmptyState, Pagination, TableSkeleton } from './ui'

export default function DataTable({
  rows = [],
  loading = false,
  columns = [],
  rowKey = 'id',
  filterTabs,
  tabValue,
  onTabChange,
  search = '',
  onSearch,
  searchPlaceholder = '',
  sortKey,
  sortDir,
  onSort,
  page = 1,
  lastPage = 1,
  total = 0,
  perPage = 15,
  onPageChange,
  selectable = false,
  selected = [],
  onSelectedChange,
  bulkActions = [],
  onBulk,
  onRowClick,
  emptyTitle = '',
  emptyDescription = '',
  toolbar,
}) {
  const { t } = useTranslation()
  const [term, setTerm] = useState(search)

  useEffect(() => {
    const t = setTimeout(() => onSearch?.(term), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term])

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r[rowKey]))
  const someSelected = rows.some((r) => selected.includes(r[rowKey]))

  const toggleAll = () => {
    if (allSelected) {
      onSelectedChange?.(selected.filter((id) => !rows.some((r) => r[rowKey] === id)))
    } else {
      const ids = new Set(selected)
      rows.forEach((r) => ids.add(r[rowKey]))
      onSelectedChange?.([...ids])
    }
  }

  const toggleOne = (id) => {
    onSelectedChange?.(
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
    )
  }

  const headerCell = (col) => {
    if (!col.sortable) return col.label
    const active = sortKey === col.key
    return (
      <button
        type="button"
        onClick={() => onSort?.(col.key)}
        className="inline-flex items-center gap-1.5 text-slate-700 transition-colors hover:text-slate-900"
      >
        {col.label}
        {active ? (
          sortDir === 'asc' ? (
            <ArrowUp className="size-3.5 text-green-600" />
          ) : (
            <ArrowDown className="size-3.5 text-green-600" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 text-slate-300" />
        )}
      </button>
    )
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_12px_32px_-16px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/60">
      <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {filterTabs && onTabChange ? (
            <div className="flex max-w-full gap-1 overflow-x-auto no-scrollbar rounded-2xl bg-slate-100 p-1">
              {filterTabs.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => onTabChange(t.value)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-bold transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-200',
                    tabValue === t.value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800',
                  )}
                >
                  {t.label}
                  {typeof t.count === 'number' && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-black',
                        tabValue === t.value ? 'bg-green-500/15 text-green-700' : 'bg-slate-200/70 text-slate-500',
                      )}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbar}
            {onSearch && (
              <div className="relative">
                <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder={searchPlaceholder || t('admin.table.search')}
                  aria-label={searchPlaceholder || t('admin.table.search')}
                  className="h-9 w-full rounded-lg border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] ps-10 pe-4 text-xs sm:text-sm text-ink dark:text-on-ink outline-none transition-[color,background-color,border-color,opacity,transform,box-shadow] placeholder-muted dark:placeholder-[#B2B9B3]/50 focus:border-lime dark:focus:border-[#D0FF38] focus:ring-2 focus:ring-lime/25 sm:w-64"
                />
              </div>
            )}
          </div>
        </div>

        {selectable && selected.length > 0 && (
          <div className="fade-in flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ink dark:bg-[#252B27] px-4 py-2.5">
            <p className="text-xs font-bold text-white">
              {t('admin.table.selectedCount', { count: selected.length })}
            </p>
            <div className="flex flex-wrap gap-2">
              {bulkActions.map((a) => (
                <Button
                  key={a.action}
                  size="sm"
                  variant={a.tone || 'primary'}
                  onClick={() => onBulk?.(a.action)}
                >
                  {a.label}
                </Button>
              ))}
              <Button size="sm" variant="ghost" className="!text-slate-300 hover:!bg-white/10" onClick={() => onSelectedChange?.([])}>
                {t('admin.table.clearSelection')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="p-5">
          <TableSkeleton rows={6} columns={columns.length} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={emptyTitle || t('admin.table.empty')}
          description={emptyDescription || t('admin.table.emptyDesc')}
          icon={Inbox}
        />
      ) : (
        <>
        <div className="md:hidden divide-y divide-line dark:divide-[#303832]">
          {rows.map((row) => {
            const id = row[rowKey]
            const isSelected = selected.includes(id)
            const titleCol = columns[0]
            const restCols = columns.slice(1)
            const cellValue = (col) => (col.render ? col.render(row) : row[col.key] ?? '—')
            return (
              <div
                key={id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'space-y-2.5 p-3.5',
                  onRowClick && 'cursor-pointer active:bg-paper-2/40 dark:active:bg-[#252B27]/40',
                  isSelected && 'bg-lime/15 dark:bg-[#D0FF38]/10',
                )}
              >
                <div className="flex items-start gap-3">
                  {selectable && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleOne(id)}
                      className="mt-1 size-5 shrink-0 rounded border-slate-300 accent-lime dark:accent-[#D0FF38]"
                      aria-label={String(id)}
                    />
                  )}
                  <div className="min-w-0 flex-1 text-sm font-bold text-ink dark:text-on-ink break-words">
                    {titleCol ? cellValue(titleCol) : null}
                  </div>
                </div>
                {restCols.length > 0 && (() => {
                  const actionCols = restCols.filter((c) => c.key === 'actions')
                  const dataCols = restCols.filter((c) => c.key !== 'actions')
                  const field = (col) => (
                    <div key={col.key} className="min-w-0">
                      {typeof col.label === 'string' && col.label && (
                        <dt className="font-bold text-muted dark:text-[#B2B9B3]">{col.label}</dt>
                      )}
                      <dd className="mt-0.5 break-words font-semibold text-ink dark:text-on-ink">{cellValue(col)}</dd>
                    </div>
                  )
                  return (
                    <>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">{dataCols.slice(0, 2).map(field)}</dl>
                      {dataCols.length > 2 && (
                        <details className="group text-xs" onClick={(e) => e.stopPropagation()}>
                          <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-ink">
                            <span className="group-open:hidden">عرض التفاصيل</span>
                            <span className="hidden group-open:inline">إخفاء التفاصيل</span>
                          </summary>
                          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3">{dataCols.slice(2).map(field)}</dl>
                        </details>
                      )}
                      {actionCols.map((col) => (
                        <div key={col.key} onClick={(e) => e.stopPropagation()} className="flex flex-wrap gap-2">
                          {cellValue(col)}
                        </div>
                      ))}
                    </>
                  )
                })()}
              </div>
            )
          })}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-0 text-start xl:min-w-[720px]">
            <thead>
              <tr className="border-b border-line dark:border-[#303832] bg-paper dark:bg-[#252B27]">
                {selectable && (
                  <th className="w-12 px-5 py-3.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected && !allSelected
                      }}
                      onChange={toggleAll}
                      className="size-4 rounded border-slate-300 accent-lime dark:accent-[#D0FF38]"
                    />
                  </th>
                )}
                {columns.map((col) => (
                  <th key={col.key} className={cn('px-3 py-3 text-start text-[11px] xl:px-5 xl:py-3.5 font-black text-muted dark:text-[#B2B9B3]', col.className)}>
                    {headerCell(col)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const id = row[rowKey]
                const isSelected = selected.includes(id)
                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick?.(row)}
                    onKeyDown={(e) => {
                      if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        onRowClick(row)
                      }
                    }}
                    tabIndex={onRowClick ? 0 : undefined}
                    className={cn(
                      'border-b border-line/50 dark:border-[#303832]/50 transition-colors last:border-0',
                      onRowClick ? 'cursor-pointer hover:bg-paper-2/40 dark:hover:bg-[#252B27]/40' : '',
                      isSelected && 'bg-lime/15 dark:bg-[#D0FF38]/10 text-lime-ink dark:text-on-ink',
                    )}
                    style={{ animationDelay: `${i * 20}ms` }}
                  >
                    {selectable && (
                      <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(id)}
                          className="size-4 rounded border-slate-300 accent-lime dark:accent-[#D0FF38]"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={cn('px-3 py-3 text-sm text-ink dark:text-on-ink [overflow-wrap:anywhere] xl:px-5 xl:py-3.5', col.className)}>
                        {col.render ? col.render(row) : row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      )}

      {!loading && rows.length > 0 && onPageChange && (
        <Pagination page={page} lastPage={lastPage} total={total} perPage={perPage} onChange={onPageChange} />
      )}
    </div>
  )
}
