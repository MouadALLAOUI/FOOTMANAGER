import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Eye,
  FileDown,
  Info,
  LayoutGrid,
  Lock,
  MessageSquareText,
  MoreVertical,
  Network,
  Settings2,
  Share2,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { Button, Card, Empty, Modal, SectionTitle, Skeleton, StatusBadge } from '../../../components/dashboard/ui'
import DelegatedSubmissionReviewModal from '../../../domains/committee/components/DelegatedSubmissionReviewModal'
import QuickShareCard from '../../../components/tournaments/QuickShareCard'
import { syncTournamentGroupNames } from '../../../lib/groupNames'
import OverviewTab from './overviewTab'
import TeamsTab from './teamsTab'
import DrawBoard from './draw'
import FixturesTab from './fixturesTab'
import StandingsTab from './standingsTab'
import BracketTab from './bracketTab'
import StatisticsTab from './statisticsTab'
import AnalyticsTab from './analyticsTab'
import SettingsTab from './settingsTab'
import ContentTab from './contentTab'
import CommunicationTab from './communicationTab'
import TournamentExport from './export'

const tabs = [
  { key: 'overview', icon: Info, label: 'committee.detail.overview', shortLabel: 'معلومات' },
  { key: 'draw', icon: Users, label: 'committee.detail.draw', shortLabel: 'المجموعات' },
  { key: 'fixtures', icon: CalendarDays, label: 'committee.detail.fixtures', shortLabel: 'المباريات' },
  { key: 'standings', icon: BarChart3, label: 'committee.detail.standings', shortLabel: 'الترتيب' },
  { key: 'teams', icon: Users, label: 'committee.detail.teams', shortLabel: 'الفرق' },
  { key: 'bracket', icon: Network, label: 'committee.detail.bracket', shortLabel: 'الأدوار الإقصائية' },
  { key: 'statistics', icon: Trophy, label: 'committee.detail.statistics', shortLabel: 'الإحصائيات' },
  { key: 'analytics', icon: BarChart3, label: 'committee.detail.analytics', shortLabel: 'التحليلات' },
  { key: 'content', icon: LayoutGrid, label: 'committee.detail.content', shortLabel: 'الأخبار' },
  { key: 'communication', icon: MessageSquareText, label: 'committee.detail.communication', shortLabel: 'التواصل' },
  { key: 'settings', icon: Settings2, label: 'committee.detail.settings', shortLabel: 'الإعدادات' },
]

const STATUS_LABELS_AR = {
  draft: 'قيد التنظيم',
  open_for_registration: 'التسجيل مفتوح',
  registration_closed: 'قيد التنظيم',
  in_progress: 'جارية الآن',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
}

export default function TournamentDetail() {
  const { t } = useTranslation()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab')
  const [active, setActive] = useState(initialTab && tabs.some((tb) => tb.key === initialTab) ? initialTab : 'overview')

  useEffect(() => {
    const requested = searchParams.get('tab')
    if (requested && tabs.some((tb) => tb.key === requested) && requested !== active) {
      setActive(requested)
    }
  }, [searchParams])

  const [refresh, setRefresh] = useState(0)
  const [exportOpen, setExportOpen] = useState(false)
  const [reviewSubmissionFixture, setReviewSubmissionFixture] = useState(null)
  const [pendingPickerOpen, setPendingPickerOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [fixtureFocus, setFixtureFocus] = useState(0)
  const [heroMenuOpen, setHeroMenuOpen] = useState(false)

  const { data: tour, loading } = useApi(
    () => api.get(`/committee/tournaments/${id}`).then((r) => {
      syncTournamentGroupNames(r.data.data)
      return r.data.data
    }),
    [id, refresh],
    { staleTime: 0, keepPrevious: true },
  )

  const { data: pendingSubmissionsData } = useApi(
    () => api.get(`/committee/tournaments/${id}/delegated-submissions/pending`).then((r) => r.data),
    [id, refresh],
    { staleTime: 0, keepPrevious: true },
  )

  const pendingFixtures = pendingSubmissionsData?.data || []
  const pendingCount =
    pendingSubmissionsData?.count ??
    tour?.pending_delegated_count ??
    (tour?.stats?.pending_delegated_submissions ?? 0)

  const handleReviewClick = () => {
    if (pendingFixtures.length === 1) {
      setReviewSubmissionFixture(pendingFixtures[0])
    } else if (pendingFixtures.length > 1) {
      setPendingPickerOpen(true)
    } else {
      setActive('fixtures')
    }
  }

  // Hooks must run before any early return below.
  const [scrollTick, setScrollTick] = useState(0)
  const scrollTickSeen = useRef(0)
  useEffect(() => {
    if (scrollTick === scrollTickSeen.current) return
    scrollTickSeen.current = scrollTick
    // Instant: the page's global smooth scrolling would otherwise animate (and stall in some panes).
    document.getElementById('tournament-section')?.scrollIntoView({ behavior: 'instant', block: 'start' })
  }, [scrollTick, active])

  const bump = () => setRefresh((v) => v + 1)
  syncTournamentGroupNames(tour)
  const tabProps = {
    tournament: tour,
    refresh: bump,
    refreshKey: refresh,
    setActive,
    onOpenExport: () => setExportOpen(true),
    focusRequest: fixtureFocus,
  }

  if (loading && !tour) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  if (!tour) {
    return (
      <SectionTitle
        title={t('committee.detail.notFound')}
        subtitle={t('committee.detail.notFoundDesc')}
        action={
          <Link
            to="/committee/tournaments"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] px-5 text-sm font-bold text-ink dark:text-on-ink"
          >
            <ArrowRight className="size-4 rtl:rotate-180" />
            {t('committee.detail.back')}
          </Link>
        }
      />
    )
  }

  const editableStatuses = ['draft', 'open_for_registration', 'registration_closed']
  const settingsEditable = tour.settings_editable ?? editableStatuses.includes(tour.status)

  const gatedTabs = ['draw', 'fixtures', 'standings', 'bracket', 'statistics', 'analytics']
  const teamsComplete =
    (tour.stats?.registered_teams ?? 0) === (tour.teams_count ?? 0) && (tour.stats?.registered_teams ?? 0) > 0
  const canProceed = ['in_progress', 'completed'].includes(tour.status) || teamsComplete
  const isLeague = tour.tournament_format === 'league'

  // Open a section; the effect above it scrolls to the content after it renders.
  const openSection = (key) => {
    setActive(key)
    setScrollTick((v) => v + 1)
  }

  // Completion per section, 0 to 1. Sections with no measurable progress get no fill.
  const fixtureTotal = tour.stats?.fixtures ?? 0
  const finishedTotal = tour.stats?.finished_matches ?? 0
  const matchRatio = fixtureTotal > 0 ? finishedTotal / fixtureTotal : 0
  const teamTotal = tour.teams_count ?? 0
  const teamRatio = teamTotal > 0 ? Math.min(1, (tour.stats?.registered_teams ?? 0) / teamTotal) : 0
  const overviewRatio =
    [
      teamRatio >= 1,
      fixtureTotal > 0,
      ['in_progress', 'completed'].includes(tour.status),
      finishedTotal > 0,
      tour.status !== 'draft',
    ].filter(Boolean).length / 5
  const sectionProgress = {
    overview: overviewRatio,
    teams: teamRatio,
    draw: tour.draw_confirmed ? 1 : 0,
    fixtures: matchRatio,
    standings: matchRatio,
    bracket: matchRatio,
    statistics: matchRatio,
    analytics: matchRatio,
  }

  const navGroups = [
    {
      key: 'setup',
      title: 'الإعداد',
      hint: 'الفرق والقرعة وإعدادات البطولة',
      items: [
        { key: 'overview', icon: Info, label: 'معلومات البطولة' },
        { key: 'teams', icon: Users, label: 'الفرق', badge: (tour.stats?.registered_teams ?? 0) > 0 ? tour.stats.registered_teams : null },
        ...(isLeague ? [] : [{ key: 'draw', icon: LayoutGrid, label: 'المجموعات' }]),
        { key: 'settings', icon: Settings2, label: 'الإعدادات' },
      ],
    },
    {
      key: 'competition',
      title: 'المسابقة',
      hint: 'المباريات والنتائج والترتيب',
      items: [
        { key: 'fixtures', icon: CalendarDays, label: 'المباريات', alert: pendingCount > 0 },
        { key: 'standings', icon: BarChart3, label: 'الترتيب' },
        ...(isLeague ? [] : [{ key: 'bracket', icon: Network, label: 'الأدوار الإقصائية' }]),
        { key: 'statistics', icon: Trophy, label: 'الإحصائيات' },
        { key: 'analytics', icon: BarChart3, label: 'التحليلات' },
      ],
    },
    {
      key: 'public',
      title: 'الجمهور',
      hint: 'الأخبار والتواصل مع الفرق والجمهور',
      items: [
        { key: 'content', icon: LayoutGrid, label: 'الأخبار' },
        { key: 'communication', icon: MessageSquareText, label: 'التواصل' },
      ],
    },
  ]

  // One clear next step, chosen from the state the page already knows.
  const nextStep = !canProceed
    ? {
        key: 'teams',
        title: 'أضف الفرق المشاركة',
        hint: `${tour.stats?.registered_teams ?? 0} من ${tour.teams_count ?? 0} فريقاً مسجلاً`,
        action: 'إدارة الفرق',
      }
    : pendingCount > 0
      ? {
          key: 'fixtures',
          title: `راجع ${pendingCount} نتيجة أرسلها المندوبون`,
          hint: 'لا تظهر النتيجة للجمهور قبل اعتمادها',
          action: 'مراجعة الآن',
          review: true,
        }
      : {
          key: 'fixtures',
          title: 'تابع المباريات وسجّل النتائج',
          hint: 'ستتحدث الترتيبات تلقائياً بعد كل نتيجة معتمدة',
          action: 'فتح المباريات',
        }

  const renderStep = (key, Component) => {
    if (active !== key) return null
    if (!gatedTabs.includes(key) || canProceed) return <Component {...tabProps} />
    return (
      <Card>
        <Empty
          icon={Lock}
          title={t('committee.detail.needAllTeams')}
          description={t('committee.detail.needAllTeamsCount', {
            current: tour.stats?.registered_teams ?? 0,
            expected: tour.teams_count ?? 0,
          })}
          action={
            <Button size="sm" onClick={() => setActive('teams')}>
              {t('committee.detail.teams')}
            </Button>
          }
        />
      </Card>
    )
  }

  const statusText = STATUS_LABELS_AR[tour.status] || t(`status.${tour.status}`) || 'قيد التنظيم'

  return (
    <div className="pb-24 sm:pb-10 space-y-4">
      {/* ===== Tournament header: identity, one next step, grouped sections ===== */}
      <section
        aria-label="بطاقة البطولة"
        className="overflow-hidden rounded-3xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] shadow-xs"
      >
        {/* Identity */}
        <div className="relative overflow-hidden bg-[#101211] p-4 sm:p-6 text-white">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <Link
              to="/committee/tournaments"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <ArrowRight className="size-4 rtl:rotate-180" />
              <span>كل البطولات</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={handleReviewClick}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-3 text-xs font-black text-lime-ink transition-colors hover:brightness-105 cursor-pointer"
                >
                  <ShieldAlert className="size-4 shrink-0" />
                  <span>مراجعة النتائج ({pendingCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
              >
                <Share2 className="size-4 text-lime" />
                <span>مشاركة</span>
              </button>

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
              >
                <FileDown className="size-4 text-lime" />
                <span>تصدير وطباعة</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setHeroMenuOpen((v) => !v)}
                  aria-expanded={heroMenuOpen}
                  className="inline-flex size-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                  aria-label="خيارات أخرى"
                >
                  <MoreVertical className="size-4" />
                </button>
                {heroMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setHeroMenuOpen(false)} />
                    <div className="absolute end-0 top-12 z-40 w-56 rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-1.5 shadow-xl text-ink dark:text-on-ink">
                      <Link
                        to={`/tournaments/${tour.id}`}
                        onClick={() => setHeroMenuOpen(false)}
                        className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-xs font-bold text-start hover:bg-paper dark:hover:bg-[#252B27]"
                      >
                        <Eye className="size-4 text-muted dark:text-[#B2B9B3]" />
                        <span>عرض الصفحة العامة للجمهور</span>
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-lime px-3 py-1 text-xs font-black text-lime-ink">
                {statusText}
              </span>
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/90">
                {t(`committee.tournaments.formats.${tour.tournament_format}`) || 'دوري مجموعات'}
              </span>
            </div>

            <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight [overflow-wrap:break-word] min-w-0">
              {tour.name}
            </h1>

            <dl className="mt-3 grid gap-2 text-xs font-bold text-white/85 sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <dt className="sr-only">الفرق المسجلة</dt>
                <dd className="inline-flex items-center gap-2">
                  <Users className="size-4 text-lime" />
                  <span>{tour.stats?.registered_teams ?? 0} فريقاً مسجلاً</span>
                </dd>
              </div>
              {tour.start_date && (
                <div className="flex items-center gap-2">
                  <dt className="sr-only">الفترة</dt>
                  <dd className="inline-flex items-center gap-2">
                    <CalendarDays className="size-4 text-lime" />
                    <span>
                      من {tour.start_date}
                      {tour.end_date ? ` إلى ${tour.end_date}` : ''}
                    </span>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Draft notice */}
          {tour.status === 'draft' && (
            <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-white">
              <span className="font-semibold">البطولة ما زالت مسودة. أكمل معالج الإعداد لفتح التسجيل.</span>
              <Link
                to={`/committee/tournaments/wizard?id=${tour.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-4 font-black text-lime-ink transition-colors hover:brightness-105"
              >
                <span>معالج الإعداد</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </div>
          )}
        </div>

        {/* The one next step */}
        <div className="flex flex-col gap-3 border-b border-line dark:border-[#303832] bg-paper/70 dark:bg-[#101211]/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold text-muted dark:text-[#B2B9B3]">الخطوة التالية</p>
            <p className="mt-0.5 text-sm font-black text-ink dark:text-on-ink">{nextStep.title}</p>
            <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">{nextStep.hint}</p>
          </div>
          <button
            type="button"
            onClick={
              nextStep.review
                ? handleReviewClick
                : nextStep.key === 'fixtures'
                  ? () => {
                      setFixtureFocus((v) => v + 1)
                      openSection('fixtures')
                    }
                  : () => openSection(nextStep.key)
            }
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-lime px-5 text-sm font-black text-lime-ink transition-colors hover:brightness-105 cursor-pointer"
          >
            <span>{nextStep.action}</span>
            <ArrowRight className="size-4 rtl:rotate-180" />
          </button>
        </div>

        {/* Grouped sections: each group says what it is for */}
        <nav aria-label="أقسام البطولة" className="grid gap-5 p-4 sm:p-5 md:grid-cols-3">
          {navGroups.map((group) => (
            <div key={group.key} className="min-w-0 space-y-2.5">
              <div>
                <p className="text-sm font-black text-ink dark:text-on-ink">{group.title}</p>
                <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">{group.hint}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map(({ key, icon: Icon, label, alert, badge }) => {
                  const locked = gatedTabs.includes(key) && !canProceed
                  const isCurrent = active === key
                  const progress = sectionProgress[key]
                  const pct = progress == null ? null : Math.round(progress * 100)
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={locked}
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => openSection(key)}
                      className={`relative flex min-h-20 flex-col items-start justify-between gap-2 overflow-hidden rounded-2xl border p-3 text-start transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                        isCurrent
                          ? 'border-lime bg-lime text-lime-ink'
                          : 'border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] text-ink dark:text-on-ink hover:bg-paper dark:hover:bg-[#252B27]'
                      }`}
                    >
                      {/* Completion fill: grows from the start edge with the section's progress */}
                      {pct != null && !isCurrent && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 start-0 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                          style={{ width: `${pct}%`, backgroundColor: `hsl(${Math.round(progress * 130)} 70% 45% / 0.35)` }}
                        />
                      )}
                      <span className="relative flex size-9 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10">
                        <Icon className="size-4.5" />
                      </span>
                      <span className="relative text-sm font-black leading-tight">{label}</span>
                      {pct != null && (
                        <span className="relative text-[11px] font-bold opacity-80 tabular-nums">{pct}%</span>
                      )}

                      {locked && <Lock className="absolute end-2.5 top-2.5 size-3.5 opacity-70" />}
                      {badge != null && (
                        <span className="absolute end-2.5 top-2.5 min-w-6 rounded-lg bg-black/10 dark:bg-white/10 px-1.5 text-center text-[11px] font-black leading-5">
                          {badge}
                        </span>
                      )}
                      {alert && (
                        <span
                          aria-label="بانتظار المراجعة"
                          className="absolute end-2.5 top-2.5 size-2.5 rounded-full bg-[#D92D20]"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </section>

      <div id="tournament-section" className="scroll-mt-20" />
      {active === 'overview' && <OverviewTab {...tabProps} editable={settingsEditable} setActive={setActive} />}
      {active === 'settings' && <SettingsTab {...tabProps} />}
      {active === 'teams' && <TeamsTab {...tabProps} />}
      {tour.tournament_format !== 'league' && renderStep('draw', DrawBoard)}
      {renderStep('fixtures', FixturesTab)}
      {renderStep('standings', StandingsTab)}
      {tour.tournament_format !== 'league' && renderStep('bracket', BracketTab)}
      {renderStep('statistics', StatisticsTab)}
      {renderStep('analytics', AnalyticsTab)}
      {active === 'content' && <ContentTab {...tabProps} />}
      {active === 'communication' && <CommunicationTab {...tabProps} />}

      {exportOpen && <TournamentExport tournament={tour} onClose={() => setExportOpen(false)} />}

      {pendingPickerOpen && (
        <Modal
          open={pendingPickerOpen}
          onClose={() => setPendingPickerOpen(false)}
          title="مباريات بانتظار اعتماد نتيجة المندوب"
          size="md"
        >
          <div className="space-y-3 py-1" dir="rtl">
            <p className="text-xs font-bold text-muted dark:text-[#B2B9B3]">
              اختر المباراة التي ترغب في مراجعة نتيجتها واعتمادها:
            </p>
            <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
              {pendingFixtures.map((fix) => {
                const sub = fix.delegated_submission
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    key={fix.id}
                    onClick={() => {
                      setPendingPickerOpen(false)
                      setReviewSubmissionFixture(fix)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setPendingPickerOpen(false)
                        setReviewSubmissionFixture(fix)
                      }
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-2xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] hover:bg-paper dark:hover:bg-[#252B27] transition-[color,background-color,border-color,opacity,transform,box-shadow] text-start group shadow-2xs cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-black text-xs text-ink dark:text-on-ink">
                        {fix.home_team?.id != null ? (
                          <Link
                            to={`/teams/${fix.home_team.id}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setPendingPickerOpen(false)
                            }}
                            className="hover:text-[#1F9D55] dark:hover:text-[#D0FF38] transition-colors"
                          >
                            {fix.home_team.name}
                          </Link>
                        ) : (
                          <span>{fix.home_team?.name || 'المضيف'}</span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-md bg-ink dark:bg-[#252B27] text-white px-2 py-0.5 text-xs font-mono tabular-nums">
                          <span>{sub?.home_score ?? 0}</span>
                          <span className="font-sans opacity-70">-</span>
                          <span>{sub?.away_score ?? 0}</span>
                        </span>
                        {fix.away_team?.id != null ? (
                          <Link
                            to={`/teams/${fix.away_team.id}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setPendingPickerOpen(false)
                            }}
                            className="hover:text-[#1F9D55] dark:hover:text-[#D0FF38] transition-colors"
                          >
                            {fix.away_team.name}
                          </Link>
                        ) : (
                          <span>{fix.away_team?.name || 'الضيف'}</span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-muted dark:text-[#B2B9B3] mt-1">
                        مسجلة بواسطة: <span className="text-ink dark:text-on-ink font-bold">{sub?.recorder_name || 'مندوب المباراة'}</span>
                        {sub?.anomalies?.length > 0 && (
                          <span className="ms-2 text-[#D92D20] font-bold">تنبيهات</span>
                        )}
                        {sub?.is_disputed && (
                          <span className="ms-2 text-[#D97706] font-bold">متنازع عليها</span>
                        )}
                      </p>
                    </div>
                    <ArrowRight className="size-4 text-muted group-hover:text-[#1F9D55] dark:group-hover:text-[#D0FF38] rtl:rotate-180 transition-colors" />
                  </div>
                )
              })}
            </div>
          </div>
        </Modal>
      )}

      {reviewSubmissionFixture && (
        <DelegatedSubmissionReviewModal
          isOpen={Boolean(reviewSubmissionFixture)}
          onClose={() => setReviewSubmissionFixture(null)}
          tournamentId={tour.id}
          fixture={reviewSubmissionFixture}
          onApproved={() => {
            setReviewSubmissionFixture(null)
            bump()
          }}
          onRejected={() => {
            setReviewSubmissionFixture(null)
            bump()
          }}
        />
      )}

      {shareOpen && (
        <Modal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          title="روابط المشاركة السريعة للبطولة"
          size="md"
        >
          <div className="p-1">
            <QuickShareCard tournament={tour} type="both" />
          </div>
        </Modal>
      )}
    </div>
  )
}
