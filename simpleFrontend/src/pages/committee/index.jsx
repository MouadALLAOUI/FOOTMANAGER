import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { CalendarDays, FileText, LayoutDashboard, Newspaper, PlusCircle, Trophy, Users } from 'lucide-react'
import Shell from '../../components/dashboard/Shell'
import CommitteeMobileNav from '../../domains/committee/components/CommitteeMobileNav'
import PageSkeleton from '../../components/system/PageSkeleton'

const Overview = lazy(() => import('./overview'))
const Tournaments = lazy(() => import('./tournaments'))
const TournamentDetail = lazy(() => import('./tournaments/detail'))
const TournamentWizard = lazy(() => import('./tournaments/wizard'))
const Notifications = lazy(() => import('./notifications'))
const Settings = lazy(() => import('./settings'))
const Profile = lazy(() => import('./profile'))
const TeamsPage = lazy(() => import('./workspace/teams'))
const MatchesPage = lazy(() => import('./workspace/matches'))
const MediaPage = lazy(() => import('./workspace/media'))
const RulesPage = lazy(() => import('./workspace/rules'))

const items = [
  { to: '/committee', label: 'nav.committee.overview', icon: LayoutDashboard, prefetch: () => import('./overview') },
  { to: '/committee/tournaments', label: 'nav.committee.tournaments', icon: Trophy, prefetch: () => import('./tournaments') },
  { to: '/committee/teams', label: 'nav.committee.teams', icon: Users, prefetch: () => import('./workspace/teams') },
  { to: '/committee/matches', label: 'nav.committee.matches', icon: CalendarDays, prefetch: () => import('./workspace/matches') },
  { to: '/committee/media', label: 'nav.committee.media', icon: Newspaper, prefetch: () => import('./workspace/media') },
  { to: '/committee/rules', label: 'nav.committee.rules', icon: FileText, prefetch: () => import('./workspace/rules') },
  { to: '/committee/tournaments/wizard', label: 'nav.committee.createTournament', icon: PlusCircle, prefetch: () => import('./tournaments/wizard') },
]

const quickActions = [
  { label: 'nav.committee.createTournament', to: '/committee/tournaments/wizard', icon: PlusCircle },
  { label: 'nav.committee.tournaments', to: '/committee/tournaments', icon: CalendarDays },
  { label: 'nav.committee.overview', to: '/committee', icon: LayoutDashboard },
]

export default function CommitteeDashboard() {
  const [activeTourId, setActiveTourId] = useState(() => {
    try {
      return localStorage.getItem('aji_committee_active_tournament_id') || null
    } catch {
      return null
    }
  })

  useEffect(() => {
    const handleStorage = () => {
      try {
        const id = localStorage.getItem('aji_committee_active_tournament_id')
        if (id) setActiveTourId(id)
      } catch {
        // ignore
      }
    }
    window.addEventListener('storage', handleStorage)
    window.addEventListener('aji_tournament_changed', handleStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('aji_tournament_changed', handleStorage)
    }
  }, [])

  return (
    <Shell
      items={items}
      brand="nav.committee.brand"
      homeUrl="/"
      roleLabel="shell.roleCommittee"
      quickActions={quickActions}
      notifPath="/committee/notifications"
      settingsPath="/committee/settings"
      profilePath="/committee/profile"
    >
      <div className="pb-16 lg:pb-0">
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<Overview onActiveTournamentChange={setActiveTourId} />} />
            <Route path="/tournaments" element={<Tournaments />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/media" element={<MediaPage />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/tournaments/wizard" element={<TournamentWizard />} />
            <Route path="/tournaments/create" element={<TournamentWizard />} />
            <Route path="/tournaments/:id/wizard" element={<TournamentWizard />} />
            <Route path="/tournaments/:id" element={<TournamentDetail />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </Suspense>
      </div>
      <CommitteeMobileNav activeTournamentId={activeTourId} />
    </Shell>
  )
}
