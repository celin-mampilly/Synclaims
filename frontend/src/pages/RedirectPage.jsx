import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getHomeRoute } from '../utils/roleRoutes'

// This page handles the post-login redirect
// It waits for the profile to load, then redirects to the correct dashboard
export default function Redirect() {
  const { profile, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading) {
      if (profile?.role) {
        navigate(getHomeRoute(profile.role), { replace: true })
      } else {
        navigate('/login', { replace: true })
      }
    }
  }, [profile, loading, navigate])

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#0D0D14',
      color: '#C9A84C',
      fontFamily: "'Georgia', serif",
      fontSize: '1.1rem',
    }}>
      ⚖ Loading your workspace…
    </div>
  )
}