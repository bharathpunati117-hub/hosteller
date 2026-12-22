import { Navigate } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { getDashboardPath } from '../utils/navigation'

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="page-message">Checking your session…</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!roles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />
  }

  return children
}
