import { lazy, Suspense, useMemo } from 'react'
import { Routes, Route } from 'react-router-dom'
import {
  LayoutDashboard,
  UserRound,
  Flag,
  Users,
  ShieldAlert,
  ClipboardList,
  Hotel,
  Settings,
  UserCog,
  Trophy,
  Inbox,
  BarChart3,
  Bell,
  CreditCard,
  UserPlus,
  MapPin,
  Images,
  Shield,
  ScrollText,
  Megaphone,
  LayoutTemplate,
  BadgePercent,
  Handshake,
  Percent,
  Wallet,
} from 'lucide-react'
import Shell from '../../components/admin/Shell'
import { PermissionRoute } from '../../components/auth'
import { usePermission } from '../../context/AuthContext'

const Overview = lazy(() => import('./overview'))
const Managers = lazy(() => import('./managers'))
const Owners = lazy(() => import('./owners'))
const Players = lazy(() => import('./players'))
const Committees = lazy(() => import('./committees'))
const Moderation = lazy(() => import('./moderation'))
const Facilities = lazy(() => import('./facilities'))
const Cities = lazy(() => import('./cities'))
const SettingsPage = lazy(() => import('./settings'))
const Activity = lazy(() => import('./activity'))
const Profile = lazy(() => import('./profile'))
const Messages = lazy(() => import('./messages'))
const Analytics = lazy(() => import('./analytics'))
const Notifications = lazy(() => import('./notifications'))
const Plans = lazy(() => import('./plans'))
const SubAdmins = lazy(() => import('./sub-admins'))
const Requests = lazy(() => import('./requests'))
const Presets = lazy(() => import('./presets'))
const Teams = lazy(() => import('./teams'))
const Audit = lazy(() => import('./audit'))
const Advertisers = lazy(() => import('./advertisers'))
const AdPlacements = lazy(() => import('./ad-placements'))
const Campaigns = lazy(() => import('./campaigns'))
const Sponsorships = lazy(() => import('./sponsorships'))
const Commissions = lazy(() => import('./commissions'))
const Finance = lazy(() => import('./finance'))

const navConfig = [
  {
    label: 'nav.admin.groups.main',
    items: [
      { to: '/admin', label: 'nav.admin.overview', icon: LayoutDashboard, end: true, prefetch: () => import('./overview') },
      { to: '/admin/analytics', label: 'nav.admin.analytics', icon: BarChart3, prefetch: () => import('./analytics'), permission: 'analytics.view' },
      { to: '/admin/notifications', label: 'nav.admin.notifications', icon: Bell, prefetch: () => import('./notifications') },
    ],
  },
  {
    label: 'nav.admin.groups.users',
    items: [
      { to: '/admin/managers', label: 'nav.admin.managers', icon: UserRound, prefetch: () => import('./managers'), permission: 'users.view' },
      { to: '/admin/owners', label: 'nav.admin.owners', icon: Flag, prefetch: () => import('./owners'), permission: 'users.view' },
      { to: '/admin/players', label: 'nav.admin.players', icon: Users, prefetch: () => import('./players'), permission: 'users.view' },
      { to: '/admin/committees', label: 'nav.admin.committees', icon: Trophy, prefetch: () => import('./committees'), permission: 'users.view' },
      { to: '/admin/requests', label: 'nav.admin.requests', icon: Users, prefetch: () => import('./requests'), permission: 'users.view' },
      { to: '/admin/teams', label: 'nav.admin.teams', icon: Shield, prefetch: () => import('./teams'), permission: 'users.view' },
    ],
  },
  {
    label: 'nav.admin.groups.moderation',
    items: [
      { to: '/admin/moderation', label: 'nav.admin.moderation', icon: ShieldAlert, prefetch: () => import('./moderation'), permission: 'moderation.view' },
      { to: '/admin/activities', label: 'nav.admin.activity', icon: ClipboardList, prefetch: () => import('./activity'), permission: 'activity.view' },
    ],
  },
  {
    label: 'nav.admin.groups.ads',
    items: [
      { to: '/admin/advertisers', label: 'nav.admin.advertisers', icon: Megaphone, prefetch: () => import('./advertisers'), permission: 'ads.view' },
      { to: '/admin/ad-placements', label: 'nav.admin.adPlacements', icon: LayoutTemplate, prefetch: () => import('./ad-placements'), permission: 'ads.view' },
      { to: '/admin/campaigns', label: 'nav.admin.campaigns', icon: BadgePercent, prefetch: () => import('./campaigns'), permission: 'ads.view' },
      { to: '/admin/sponsorships', label: 'nav.admin.sponsorships', icon: Handshake, prefetch: () => import('./sponsorships'), permission: 'ads.view' },
    ],
  },
  {
    label: 'nav.admin.groups.finance',
    items: [
      { to: '/admin/commissions', label: 'nav.admin.commissions', icon: Percent, prefetch: () => import('./commissions'), permission: 'commissions.view' },
      { to: '/admin/finance', label: 'nav.admin.finance', icon: Wallet, prefetch: () => import('./finance'), permission: 'finance.view' },
    ],
  },
  {
    label: 'nav.admin.groups.platform',
    items: [
      { to: '/admin/messages', label: 'nav.admin.messages', icon: Inbox, prefetch: () => import('./messages'), permission: 'messages.view' },
      { to: '/admin/cities', label: 'nav.admin.cities', icon: MapPin, prefetch: () => import('./cities'), permission: 'cities.view' },
      { to: '/admin/facilities', label: 'nav.admin.facilities', icon: Hotel, prefetch: () => import('./facilities'), permission: 'facilities.view' },
      { to: '/admin/presets', label: 'nav.admin.presets', icon: Images, prefetch: () => import('./presets'), permission: 'settings.view' },
      { to: '/admin/plans', label: 'nav.admin.plans', icon: CreditCard, prefetch: () => import('./plans'), permission: 'plans.view' },
      { to: '/admin/settings', label: 'nav.admin.settings', icon: Settings, prefetch: () => import('./settings'), permission: 'settings.view' },
      { to: '/admin/profile', label: 'nav.admin.profile', icon: UserCog, prefetch: () => import('./profile') },
    ],
  },
]

const subAdminGroup = {
  label: 'nav.admin.groups.administration',
  items: [
    { to: '/admin/sub-admins', label: 'nav.admin.subAdmins', icon: UserPlus, prefetch: () => import('./sub-admins') },
    { to: '/admin/audit', label: 'nav.admin.audit', icon: ScrollText, prefetch: () => import('./audit') },
  ],
}

import PageSkeleton from '../../components/system/PageSkeleton'

export default function AdminDashboard() {
  const can = usePermission()

  const groups = useMemo(() => {
    const filtered = navConfig
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.permission || can(item.permission)),
      }))
      .filter((group) => group.items.length > 0)

    if (can('admin.manage')) {
      filtered.push(subAdminGroup)
    }

    return filtered
  }, [can])

  return (
    <Shell groups={groups} brand="nav.admin.brand">
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/analytics" element={<PermissionRoute permission="analytics.view"><Analytics /></PermissionRoute>} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/managers" element={<PermissionRoute permission="users.view"><Managers /></PermissionRoute>} />
          <Route path="/owners" element={<PermissionRoute permission="users.view"><Owners /></PermissionRoute>} />
          <Route path="/players" element={<PermissionRoute permission="users.view"><Players /></PermissionRoute>} />
          <Route path="/committees" element={<PermissionRoute permission="users.view"><Committees /></PermissionRoute>} />
          <Route path="/requests" element={<PermissionRoute permission="users.view"><Requests /></PermissionRoute>} />
          <Route path="/teams" element={<PermissionRoute permission="users.view"><Teams /></PermissionRoute>} />
          <Route path="/moderation" element={<PermissionRoute permission="moderation.view"><Moderation /></PermissionRoute>} />
          <Route path="/facilities" element={<PermissionRoute permission="facilities.view"><Facilities /></PermissionRoute>} />
          <Route path="/plans" element={<PermissionRoute permission="plans.view"><Plans /></PermissionRoute>} />
          <Route path="/settings" element={<PermissionRoute permission="settings.view"><SettingsPage /></PermissionRoute>} />
          <Route path="/messages" element={<PermissionRoute permission="messages.view"><Messages /></PermissionRoute>} />
          <Route path="/cities" element={<PermissionRoute permission="cities.view"><Cities /></PermissionRoute>} />
          <Route path="/presets" element={<PermissionRoute permission="settings.view"><Presets /></PermissionRoute>} />
          <Route path="/activities" element={<PermissionRoute permission="activity.view"><Activity /></PermissionRoute>} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/sub-admins" element={<PermissionRoute permission="admin.manage"><SubAdmins /></PermissionRoute>} />
          <Route path="/advertisers" element={<PermissionRoute permission="ads.view"><Advertisers /></PermissionRoute>} />
          <Route path="/ad-placements" element={<PermissionRoute permission="ads.view"><AdPlacements /></PermissionRoute>} />
          <Route path="/campaigns" element={<PermissionRoute permission="ads.view"><Campaigns /></PermissionRoute>} />
          <Route path="/sponsorships" element={<PermissionRoute permission="ads.view"><Sponsorships /></PermissionRoute>} />
          <Route path="/commissions" element={<PermissionRoute permission="commissions.view"><Commissions /></PermissionRoute>} />
          <Route path="/finance" element={<PermissionRoute permission="finance.view"><Finance /></PermissionRoute>} />
          <Route path="/audit" element={<PermissionRoute permission="admin.manage"><Audit /></PermissionRoute>} />
        </Routes>
      </Suspense>
    </Shell>
  )
}
