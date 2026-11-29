import { useEffect, useState } from 'react'
import { BarChart3, BookOpen, CalendarDays, FileDown, Plus, Printer, RotateCcw, Save, Trash2, Trophy } from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { useToast } from '../../../components/ui/Toast'
import { appConfirm } from '../../../components/ui/AppConfirm'
import PageSkeleton from '../../../components/system/PageSkeleton'
import TournamentSection from './TournamentSection'

const inputCls =
  'w-full rounded-xl border border-line dark:border-[#303832] bg-paper dark:bg-[#101211] px-3 py-2 text-sm font-semibold text-ink dark:text-on-ink outline-none focus:border-lime focus:ring-2 focus:ring-lime/40'

// One regulation: its title, its text, on/off, and delete for custom rules.
function RuleCard({ rule, onChange, onRemove }) {
  return (
    <article className="rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-black ${
              rule.source === 'fifa' ? 'bg-lime/25 text-lime-ink dark:text-[#D0FF38]' : 'bg-paper-2 dark:bg-[#252B27] text-muted dark:text-[#B2B9B3]'
            }`}
          >
            {rule.source === 'fifa' ? 'أساسية (الفيفا)' : 'مخصصة'}
          </span>
          <input
            value={rule.title}
            onChange={(e) => onChange({ ...rule, title: e.target.value })}
            aria-label="عنوان القاعدة"
            className="min-w-0 flex-1 bg-transparent text-sm font-black text-ink dark:text-on-ink outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={rule.enabled}
            onClick={() => onChange({ ...rule, enabled: !rule.enabled })}
            className={`inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-black transition-colors cursor-pointer ${
              rule.enabled ? 'bg-lime text-lime-ink' : 'bg-paper dark:bg-[#252B27] text-muted dark:text-[#B2B9B3]'
            }`}
          >
            {rule.enabled ? 'مفعّلة' : 'موقوفة'}
          </button>
          {rule.source === 'custom' && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="حذف القاعدة"
              className="grid size-9 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>
      <textarea
        rows={3}
        value={rule.body || ''}
        onChange={(e) => onChange({ ...rule, body: e.target.value })}
        aria-label="نص القاعدة"
        className={`${inputCls} resize-y`}
      />
    </article>
  )
}

function ReportLink({ icon: Icon, title, text, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-20 w-full items-start gap-3 rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-4 text-start transition-colors hover:bg-paper dark:hover:bg-[#252B27] cursor-pointer"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime/25 text-lime-ink dark:text-[#D0FF38]">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-black text-ink dark:text-on-ink">{title}</span>
        <span className="block text-xs font-semibold text-muted dark:text-[#B2B9B3]">{text}</span>
      </span>
    </button>
  )
}

function RulesEditor({ tournament, setActive }) {
  const { toast } = useToast()
  const { data, loading, refetch } = useApi(
    () => api.get(`/committee/tournaments/${tournament.id}/regulations`).then((r) => r.data.data),
    [tournament.id],
  )
  const [rules, setRules] = useState([])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (data) {
      setRules(data.regulations || [])
      setDirty(false)
    }
  }, [data])

  const update = (next) => {
    setRules(next)
    setDirty(true)
  }

  const save = async () => {
    setBusy(true)
    try {
      await api.put(`/committee/tournaments/${tournament.id}/regulations`, { regulations: rules })
      toast.success('تم حفظ القوانين')
      setDirty(false)
      refetch()
    } catch (e) {
      toast.error(e.response?.data?.message || 'تعذر حفظ القوانين')
    } finally {
      setBusy(false)
    }
  }

  const resetToDefaults = async () => {
    if (!(await appConfirm('استعادة القوانين الأساسية؟ ستُحذف القوانين المخصصة وتعديلاتك على النصوص.'))) return
    update((data?.defaults || []).map((r) => ({ ...r })))
  }

  const addCustom = () => {
    update([
      ...rules,
      { key: `custom_${Date.now()}`, title: 'قاعدة جديدة', body: '', source: 'custom', enabled: true },
    ])
  }

  const remove = async (rule) => {
    if (!(await appConfirm(`حذف القاعدة «${rule.title}»؟`))) return
    update(rules.filter((r) => r.key !== rule.key))
  }

  if (loading && !data) return <PageSkeleton />

  return (
    <div className="print-area space-y-8">
      <section aria-labelledby="rules-title" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="rules-title" className="text-base font-black text-ink dark:text-on-ink">القوانين واللوائح</h2>
            <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">
              القوانين الأساسية مأخوذة من قواعد الفيفا العامة. عدّلها أو أوقفها أو أضف قواعدك الخاصة.
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] px-4 text-xs font-black text-ink dark:text-on-ink cursor-pointer"
            >
              <Printer className="size-4" />
              طباعة
            </button>
            <button
              type="button"
              onClick={resetToDefaults}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] px-4 text-xs font-black text-ink dark:text-on-ink cursor-pointer"
            >
              <RotateCcw className="size-4" />
              استعادة الأساسية
            </button>
            <button
              type="button"
              onClick={addCustom}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] px-4 text-xs font-black text-ink dark:text-on-ink cursor-pointer"
            >
              <Plus className="size-4" />
              إضافة قاعدة
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || busy}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-4 text-xs font-black text-lime-ink disabled:opacity-50 cursor-pointer"
            >
              <Save className="size-4" />
              {busy ? 'جارٍ الحفظ…' : dirty ? 'حفظ التغييرات' : 'محفوظة'}
            </button>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {rules.map((rule) => (
            <RuleCard
              key={rule.key}
              rule={rule}
              onChange={(next) => update(rules.map((r) => (r.key === rule.key ? next : r)))}
              onRemove={() => remove(rule)}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="reports-title" className="space-y-4">
        <div>
          <h2 id="reports-title" className="text-base font-black text-ink dark:text-on-ink">التقارير</h2>
          <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">
            افتح التقرير الذي تحتاجه. التقرير الختامي PDF يُصدَّر من زر «تصدير وطباعة» في أعلى صفحة البطولة.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ReportLink icon={Trophy} title="الترتيب والنتائج" text="جدول الترتيب ونتائج المباريات" onOpen={() => setActive('standings')} />
          <ReportLink icon={BarChart3} title="الإحصائيات" text="الهدافون والبطاقات وأفضل الفرق" onOpen={() => setActive('statistics')} />
          <ReportLink icon={CalendarDays} title="التحليلات" text="تقدم البطولة عبر الزمن" onOpen={() => setActive('analytics')} />
          <ReportLink icon={FileDown} title="التقرير الختامي" text="تصدير PDF وطباعة كاملة" onOpen={() => setActive('overview')} />
        </div>
      </section>

      <p className="flex items-center gap-2 text-xs font-semibold text-muted dark:text-[#B2B9B3]">
        <BookOpen className="size-4" />
        القوانين المفعّلة تظهر لاحقاً في صفحة البطولة العامة.
      </p>
    </div>
  )
}

// Rules, reports and the official documents of the tournament.
export default function RulesPage() {
  return (
    <TournamentSection
      title="القوانين والتقارير"
      subtitle="لوائح البطولة وقوانينها، وتقاريرها الرسمية."
      render={(props) => <RulesEditor tournament={props.tournament} setActive={props.setActive} />}
    />
  )
}
