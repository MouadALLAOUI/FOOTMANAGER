import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Ban,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  DoorClosed,
  Eye,
  FileEdit,
  Globe,
  ListChecks,
  Megaphone,
  Play,
  Trash2,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import api from '../../../api/client'
import { useApi } from '../../../hooks/useApi'
import { Button, Card, Skeleton } from '../../../components/dashboard/ui'
import LiveMatchActivity from '../../../components/LiveMatchActivity'
import { useToast } from '../../../components/ui/Toast'
import { toastApiError } from '../../../lib/errors'
import { appConfirm } from '../../../components/ui/AppConfirm'

const fmtDate = (value) => {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString()
}

export default function OverviewTab({ tournament, refresh, refreshKey, editable, setActive }) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [busy, setBusy] = useState(null)

  const { data: progress, loading } = useApi(
    () => api.get(`/committee/tournaments/${tournament.id}/progress`).then((r) => r.data.data),
    [tournament.id, refreshKey],
  )

  const { data: registrations, loading: regLoading } = useApi(
    () => api.get(`/committee/tournaments/${tournament.id}/registrations`).then((r) => r.data.data),
    [tournament.id, refreshKey],
  )

  const isLeague = tournament.tournament_format === 'league'
  const { data: drawGroups } = useApi(
    () => api.get(`/committee/tournaments/${tournament.id}/draw`).then((r) => r.data.data),
    [tournament.id, refreshKey],
    { enabled: !isLeague },
  )

  const pending = (registrations || []).filter((r) => r.status === 'pending')

  const registered = tournament.stats?.registered_teams ?? 0
  const maxTeams = tournament.teams_count ?? 0
  const remaining = Math.max(0, maxTeams - registered)
  const requiresFee = tournament.requires_registration_fee ?? false
  const groupsCount = isLeague
    ? 0
    : Array.isArray(drawGroups)
      ? drawGroups.filter((g) => (g.team_count ?? g.teams?.length ?? 0) > 0).length
      : (tournament.stats?.groups ?? 0)
  const fixturesCount = tournament.stats?.fixtures ?? 0
  const finishedCount = tournament.stats?.finished_matches ?? 0

  // Compute the 5 guided organization steps matching Reference Image 3
  const teamsAndGroupsDone = isLeague
    ? registered >= maxTeams && maxTeams > 0
    : Boolean(tournament.draw_confirmed) || (groupsCount > 0 && registered >= maxTeams && maxTeams > 0)
  const programmingDone = fixturesCount > 0
  const scheduleReadyDone = fixturesCount > 0 && ['in_progress', 'completed'].includes(tournament.status)
  const resultsStartedDone = finishedCount > 0
  const publishedDone = tournament.status !== 'draft'

  const guidedSteps = [
    {
      key: 'teams_groups',
      title: isLeague ? 'الفرق المشاركة' : 'الفرق والمجموعات',
      subtitle: isLeague ? 'إضافة واعتماد الفرق المشاركة في الدوري' : 'إضافة الفرق وتوزيعها على المجموعات',
      icon: Users,
      done: teamsAndGroupsDone,
      targetTab: registered < maxTeams && maxTeams > 0 ? 'teams' : isLeague ? 'teams' : 'draw',
    },
    {
      key: 'programming',
      title: 'برمجة المباريات',
      subtitle: 'إنشاء البرنامج أو إدخاله يدوياً',
      icon: CalendarDays,
      done: programmingDone,
      targetTab: 'fixtures',
    },
    {
      key: 'schedule_table',
      title: 'جدول المباريات',
      subtitle: 'مراجعة وتعديل ونشر البرنامج',
      icon: ListChecks,
      done: scheduleReadyDone,
      targetTab: 'fixtures',
    },
    {
      key: 'results_entry',
      title: 'إدخال النتائج',
      subtitle: 'تسجيل النتائج وتحديث الترتيب',
      icon: Trophy,
      done: resultsStartedDone,
      targetTab: 'fixtures',
    },
    {
      key: 'publish_follow',
      title: 'النشر والمتابعة',
      subtitle: 'إتاحة البطولة للجمهور',
      icon: Megaphone,
      done: publishedDone,
      targetTab: 'content',
    },
  ]

  const completedStepsCount = guidedSteps.filter((s) => s.done).length
  const totalStepsCount = guidedSteps.length
  const stepsPct = Math.round((completedStepsCount / totalStepsCount) * 100)
  const activeStepIndex = guidedSteps.findIndex((s) => !s.done)

  const runAction = async (key, endpoint, toastKey, confirmKey) => {
    if (confirmKey && !(await appConfirm(t(confirmKey)))) return
    setBusy(key)
    try {
      await api.post(`/committee/tournaments/${tournament.id}${endpoint}`)
      toast.success(t(toastKey))
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(null)
    }
  }

  const respond = async (teamId, action) => {
    setBusy(`respond-${teamId}`)
    try {
      await api.post(`/committee/tournaments/${tournament.id}/teams/${teamId}/${action}`)
      toast.success(t(action === 'approve' ? 'committee.detail.approveRequestToast' : 'committee.detail.rejectRequestToast'))
      refresh()
    } catch (e) {
      toastApiError(e, t)
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    if (!(await appConfirm(t('committee.detail.deleteConfirm')))) return
    setBusy('delete')
    try {
      await api.delete(`/committee/tournaments/${tournament.id}`)
      toast.success(t('committee.detail.deletedToast'))
      window.location.href = '/committee/tournaments'
    } catch (e) {
      toastApiError(e, t)
      setBusy(null)
    }
  }

  const periodStart = fmtDate(tournament.registration_start_at)
  const periodEnd = fmtDate(tournament.registration_end_at)

  // The single main action for the current registration stage.
  const mainAction = !editable ? (
    <Link
      to={`/tournaments/${tournament.id}`}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-5 text-sm font-black text-lime-ink transition-colors hover:brightness-105"
    >
      <Eye className="size-4" />
      {t('committee.detail.viewPublic')}
    </Link>
  ) : tournament.status === 'draft' ? (
    <Button
      loading={busy === 'openRegistration'}
      onClick={() =>
        runAction(
          'openRegistration',
          '/open-registration',
          'committee.detail.openRegistrationToast',
          'committee.detail.openRegistrationConfirm',
        )
      }
    >
      <Globe className="size-4" />
      {t('committee.detail.openRegistration')}
    </Button>
  ) : tournament.status === 'open_for_registration' ? (
    <Button
      loading={busy === 'closeRegistration'}
      onClick={() =>
        runAction(
          'closeRegistration',
          '/close-registration',
          'committee.detail.closeRegistrationToast',
          'committee.detail.closeRegistrationConfirm',
        )
      }
    >
      <DoorClosed className="size-4" />
      {t('committee.detail.closeRegistration')}
    </Button>
  ) : tournament.status === 'registration_closed' ? (
    <Button
      loading={busy === 'startTournament'}
      disabled={remaining > 0}
      title={remaining > 0 ? t('committee.detail.startRequired') : undefined}
      onClick={() =>
        runAction(
          'startTournament',
          '/start',
          'committee.detail.startTournamentToast',
          'committee.detail.startTournamentConfirm',
        )
      }
    >
      <Play className="size-4" />
      {t('committee.detail.startTournament')}
    </Button>
  ) : null

  const canCancel = editable && !['completed', 'cancelled'].includes(tournament.status)

  return (
    <div className="space-y-5">
      {/* 1. The ordered steps: what to do next, in order of importance */}
      <section
        aria-labelledby="overview-steps-title"
        className="rounded-3xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] p-4 sm:p-5 shadow-2xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="overview-steps-title" className="text-base sm:text-lg font-black text-ink dark:text-on-ink">
              خطوات تنظيم البطولة
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-muted dark:text-[#B2B9B3]">
              نفّذ الخطوات بالترتيب. الخطوة المميزة هي التالية.
            </p>
          </div>
          <p className="text-xs font-bold text-muted dark:text-[#B2B9B3] tabular-nums">
            {completedStepsCount} من {totalStepsCount} مكتملة
          </p>
        </div>

        <div className="mt-4 relative h-2.5 w-full overflow-hidden rounded-full bg-paper-2 dark:bg-[#252B27]" role="progressbar" aria-valuenow={stepsPct} aria-valuemin={0} aria-valuemax={100} aria-label="نسبة اكتمال الخطوات">
          <div
            className="h-full rounded-full bg-lime dark:bg-[#D0FF38] transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${stepsPct}%` }}
          />
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-16 rounded-2xl" />
          </div>
        ) : (
          <ol className="mt-4 space-y-2.5">
            {guidedSteps.map((step, idx) => {
              const Icon = step.icon
              const isCurrent = idx === activeStepIndex
              return (
                <li key={step.key}>
                  <button
                    type="button"
                    onClick={() => setActive?.(step.targetTab)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3.5 sm:p-4 text-start transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-lime dark:border-[#D0FF38] bg-lime/15 dark:bg-[#D0FF38]/10'
                        : 'border-line dark:border-[#303832] bg-paper/60 dark:bg-[#252B27]/50 hover:bg-paper dark:hover:bg-[#252B27]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] text-ink dark:text-on-ink">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-ink dark:text-on-ink">{step.title}</span>
                          {isCurrent && (
                            <span className="rounded-md bg-lime px-1.5 py-0.5 text-[11px] font-black text-lime-ink">الخطوة التالية</span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs font-semibold text-muted dark:text-[#B2B9B3]">{step.subtitle}</span>
                      </span>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      {step.done && (
                        <span className="flex size-6 items-center justify-center rounded-full bg-lime dark:bg-[#30D158] text-lime-ink">
                          <Check className="size-3.5 stroke-[3]" />
                        </span>
                      )}
                      <ChevronLeft className="size-4 text-muted dark:text-[#B2B9B3]" />
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {/* 2. Pending join requests, only when someone waits for an answer */}
      {pending.length > 0 && (
        <Card title={t('committee.detail.pendingRequests')} subtitle={t('committee.detail.pendingRequestsDesc')}>
          {regLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : (
            <div className="space-y-2.5">
              {pending.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink dark:text-on-ink">
                      {r.team?.id != null ? (
                        <Link to={`/teams/${r.team.id}`} className="hover:text-[#1F9D55] dark:hover:text-[#D0FF38] transition-colors">
                          {r.team.name}
                        </Link>
                      ) : (
                        r.team?.name
                      )}
                    </p>
                    {r.team?.city && <p className="text-[11px] text-muted dark:text-[#B2B9B3]">{r.team.city}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" loading={busy === `respond-${r.team?.id}`} onClick={() => respond(r.team?.id, 'approve')}>
                      <Check className="size-3.5" />
                      {t('committee.detail.approveRequest')}
                    </Button>
                    <Button
                      size="sm"
                      variant="dangerSoft"
                      loading={busy === `respond-${r.team?.id}`}
                      onClick={async () => {
                        if (!(await appConfirm(t('committee.detail.rejectRequestConfirm')))) return
                        respond(r.team?.id, 'reject')
                      }}
                    >
                      <X className="size-3.5" />
                      {t('committee.detail.rejectRequest')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 3. Registration: its facts and the one action for this stage */}
      <Card title={t('committee.detail.registrationInfo')}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted dark:text-[#B2B9B3]">
              <CalendarClock className="size-3.5" />
              {t('committee.detail.registrationPeriod')}
            </div>
            <p className="mt-1 text-sm font-bold text-ink dark:text-on-ink">
              {periodStart || periodEnd
                ? `${periodStart || '—'} → ${periodEnd || '—'}`
                : t('committee.detail.noRegistrationPeriod')}
            </p>
          </div>
          <div className="rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted dark:text-[#B2B9B3]">
              <Wallet className="size-3.5" />
              {t('committee.detail.registrationFee')}
            </div>
            <p className="mt-1 text-sm font-bold text-ink dark:text-on-ink">
              {requiresFee ? `${tournament.registration_fee} DH` : t('committee.detail.feeFree')}
            </p>
          </div>
          <div className="rounded-2xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted dark:text-[#B2B9B3]">
              <Users className="size-3.5" />
              {t('committee.detail.capacityLabel')}
            </div>
            <p className="mt-1 text-sm font-bold text-ink dark:text-on-ink">
              {t('committee.detail.capacity', { count: registered, max: maxTeams })}
            </p>
            {remaining > 0 && (
              <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">
                {t('manager.tournaments.remaining', { count: remaining })}
              </p>
            )}
          </div>
          {tournament.first_match_day && (
            <div className="rounded-2xl border border-lime/50 dark:border-[#D0FF38]/30 bg-lime/10 dark:bg-[#D0FF38]/10 px-4 py-3.5 sm:col-span-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F9D55] dark:text-[#D0FF38]">
                <CalendarDays className="size-3.5" />
                اليوم الأول للدوري (المعتمد للجدولة)
              </div>
              <p className="mt-1 text-sm font-black text-ink dark:text-on-ink">{tournament.first_match_day}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {mainAction}
          {editable && tournament.status === 'draft' && (
            <Link
              to={'/committee/tournaments/wizard?id=' + tournament.id}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line dark:border-[#303832] bg-paper dark:bg-[#252B27] px-4 text-sm font-bold text-ink dark:text-on-ink transition-colors hover:bg-paper-2 dark:hover:bg-[#303832]"
            >
              <FileEdit className="size-4" />
              متابعة معالج البطولة
            </Link>
          )}
        </div>
      </Card>

      <LiveMatchActivity
        load={() => api.get(`/committee/tournaments/${tournament.id}/live`).then((r) => r.data.data)}
        deps={[tournament.id]}
      />

      {/* 4. Irreversible actions, kept apart from the normal flow */}
      {editable && (canCancel || tournament.status === 'draft') && (
        <section
          aria-label="إجراءات الإلغاء"
          className="rounded-3xl border border-[#D92D20]/25 bg-[#D92D20]/5 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-black text-ink dark:text-on-ink">إجراءات تغيّر مسار البطولة</p>
            <p className="text-xs font-semibold text-muted dark:text-[#B2B9B3]">
              تطلب النافذة تأكيداً قبل التنفيذ.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {tournament.status === 'draft' && (
              <Button variant="dangerSoft" loading={busy === 'delete'} onClick={remove}>
                <Trash2 className="size-4" />
                {t('committee.detail.delete')}
              </Button>
            )}
            {canCancel && (
              <Button
                variant="dangerSoft"
                loading={busy === 'cancelTournament'}
                onClick={() =>
                  runAction(
                    'cancelTournament',
                    '/cancel',
                    'committee.detail.cancelToast',
                    'committee.detail.cancelTournamentConfirm',
                  )
                }
              >
                <Ban className="size-4" />
                {t('committee.detail.cancelTournament')}
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
