import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const ROLE_CONFIG = {
  claimant_advocate: {
    label: "Claimant's Advocate",
    color: '#4F8EF7',
    navItems: [
      { label: 'Dashboard', path: '/ca/dashboard', icon: '◈' },
      { label: 'File a Claim', path: '/ca/file-claim', icon: '+' },
    ]
  },
  respondent_advocate: {
    label: "Respondent's Advocate",
    color: '#7C5CBF',
    navItems: [
      { label: 'Dashboard', path: '/ra/dashboard', icon: '◈' },
    ]
  },
  insurer: {
    label: 'Insurance Company',
    color: '#2ECC8A',
    navItems: [
      { label: 'Dashboard', path: '/ins/dashboard', icon: '◈' },
      { label: 'Analytics', path: '/ins/analytics', icon: '▦' },
    ]
  },
  insurer_advocate: {
    label: "Insurer's Advocate",
    color: '#E8834A',
    navItems: [
      { label: 'Dashboard', path: '/ia/dashboard', icon: '◈' },
    ]
  },
  investigator: {
    label: 'Investigator',
    color: '#E84A6B',
    navItems: [
      { label: 'Dashboard', path: '/inv/dashboard', icon: '◈' },
    ]
  },
}

export default function DashboardLayout({ children }) {
  const { profile, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const config = ROLE_CONFIG[profile?.role] || {}
  const roleColor = config.color || '#C9A84C'

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div style={styles.root}>
      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? '240px' : '64px' }}>
        {/* Logo */}
        <div style={styles.sidebarLogo}>
          <span style={styles.logoMark}>⚖</span>
          {sidebarOpen && <span style={styles.logoText}>ClaimBridge</span>}
        </div>

        {/* Role badge */}
        {sidebarOpen && (
          <div style={{ ...styles.roleBadge, borderColor: roleColor, color: roleColor }}>
            {config.label || profile?.role}
          </div>
        )}

        {/* Nav */}
        <nav style={styles.nav}>
          {(config.navItems || []).map(item => {
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                style={{
                  ...styles.navItem,
                  background: active ? `${roleColor}18` : 'transparent',
                  borderLeft: active ? `3px solid ${roleColor}` : '3px solid transparent',
                  color: active ? roleColor : '#888899',
                }}
              >
                <span style={styles.navIcon}>{item.icon}</span>
                {sidebarOpen && <span style={styles.navLabel}>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Bottom: user + logout */}
        <div style={styles.sidebarBottom}>
          {sidebarOpen && profile && (
            <div style={styles.userInfo}>
              <div style={{ ...styles.avatar, background: roleColor }}>
                {profile.full_name?.charAt(0).toUpperCase()}
              </div>
              <div style={styles.userMeta}>
                <div style={styles.userName}>{profile.full_name}</div>
                <div style={styles.userEmail}>{profile.email}</div>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            style={styles.logoutBtn}
            title="Sign out"
          >
            <span>↩</span>
            {sidebarOpen && <span>Sign out</span>}
          </button>
        </div>

        {/* Toggle */}
        <button
          onClick={() => setSidebarOpen(o => !o)}
          style={styles.toggleBtn}
        >
          {sidebarOpen ? '‹' : '›'}
        </button>
      </aside>

      {/* Main content */}
      <main style={styles.main}>
        {children}
      </main>
    </div>
  )
}

const styles = {
  root: {
    display: 'flex',
    minHeight: '100vh',
    background: '#0B0B15',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
  },
  sidebar: {
    background: '#0D0D18',
    borderRight: '1px solid #1A1A28',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    top: 0,
    left: 0,
    height: '100vh',
    transition: 'width 0.2s',
    overflow: 'hidden',
    zIndex: 100,
  },
  sidebarLogo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '24px 20px 20px',
    borderBottom: '1px solid #1A1A28',
  },
  logoMark: {
    fontSize: '22px',
    color: '#C9A84C',
    flexShrink: 0,
  },
  logoText: {
    fontSize: '17px',
    fontWeight: '700',
    color: '#F5F0E8',
    whiteSpace: 'nowrap',
    fontFamily: "'Georgia', serif",
  },
  roleBadge: {
    margin: '12px 16px',
    padding: '6px 10px',
    border: '1px solid',
    borderRadius: '6px',
    fontSize: '0.72rem',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  nav: {
    flex: 1,
    padding: '8px 0',
    overflowY: 'auto',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 20px',
    textDecoration: 'none',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    fontSize: '0.88rem',
    fontWeight: '500',
  },
  navIcon: {
    fontSize: '16px',
    flexShrink: 0,
    width: '20px',
    textAlign: 'center',
  },
  navLabel: {},
  sidebarBottom: {
    borderTop: '1px solid #1A1A28',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    overflow: 'hidden',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#0D0D18',
    fontWeight: '700',
    fontSize: '13px',
    flexShrink: 0,
  },
  userMeta: {
    overflow: 'hidden',
  },
  userName: {
    color: '#F5F0E8',
    fontSize: '0.82rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userEmail: {
    color: '#555570',
    fontSize: '0.72rem',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'transparent',
    border: '1px solid #2A2A3A',
    borderRadius: '6px',
    color: '#666680',
    padding: '8px 12px',
    cursor: 'pointer',
    fontSize: '0.82rem',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  },
  toggleBtn: {
    position: 'absolute',
    top: '50%',
    right: '-12px',
    transform: 'translateY(-50%)',
    background: '#1A1A28',
    border: '1px solid #2A2A3A',
    borderRadius: '50%',
    width: '24px',
    height: '24px',
    color: '#888899',
    cursor: 'pointer',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    marginLeft: '240px',
    padding: '32px',
    minHeight: '100vh',
    transition: 'margin-left 0.2s',
  },
}