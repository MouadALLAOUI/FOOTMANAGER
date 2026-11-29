import { Navigate } from 'react-router-dom'
import { useAuth, usePermission, homeForRole } from '../context/AuthContext'

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a101a]">
      <div className="flex flex-col items-center gap-4">
        <div className="size-12 animate-spin rounded-full border-4 border-green-500/20 border-t-green-500" />
        <p className="text-sm font-semibold text-white/60">...جارِ التحميل</p>
      </div>
    </div>
  )
}

export function ProtectedRoute({ role, allowedRoles, children }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  const roles = allowedRoles ?? (role ? [role] : null)
  if (roles) {
    const allowed = roles.includes(user.role) || (roles.includes('admin') && user.role === 'sub_admin')
    if (!allowed) return <Navigate to={homeForRole(user.role)} replace />
  }
  if (user.status !== 'approved') return <Navigate to="/pending" replace />

  return children
}

export function OnboardingRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'manager' && user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}

export function PermissionRoute({ permission, children }) {
  const can = usePermission()

  if (!can(permission)) {
    return <Navigate to="/admin" replace />
  }

  return children
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (user) {
    if (user.status !== 'approved') return <Navigate to="/pending" replace />
    // A pending invite link must survive login: stay on the auth page so the
    // login form can finish navigating back to it instead of the role home.
    const inviteRedirect =
      localStorage.getItem('match_invite_redirect') || sessionStorage.getItem('match_invite_redirect')
    if (!inviteRedirect) return <Navigate to={homeForRole(user.role)} replace />
  }

  return children
}
