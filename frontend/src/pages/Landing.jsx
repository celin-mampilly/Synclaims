import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getHomeRoute } from '../utils/roleRoutes'

export default function Landing() {
  const { profile, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading) {
      if (profile?.role) {
        navigate(getHomeRoute(profile.role))
      } else {
        navigate('/login')
      }
    }
  }, [profile, loading, navigate])

  return (
    <div style={{ background: '#0B0B15', minHeight: '100vh' }} />
  )
}