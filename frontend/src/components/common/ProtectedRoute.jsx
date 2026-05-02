import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute({ role }) {
  const { user, profile, loading } = useAuth()

  if (loading) return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#0B0B15',
      color: '#C9A84C',
      fontFamily: "'Georgia', serif",
      fontSize: '1.1rem',
    }}>
      ⚖ Loading...
    </div>
  )

  if (!user) return <Navigate to="/login" replace />
  if (profile?.role !== role) return <Navigate to="/login" replace />
  return <Outlet />
}