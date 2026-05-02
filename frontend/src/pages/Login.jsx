import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { getHomeRoute } from '../utils/roleRoutes'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const result = await login(form.email, form.password)
      const role = result.profile?.role
      if (role) {
        navigate(getHomeRoute(role), { replace: true })
      } 
      else {
        navigate('/redirect', { replace: true })
      }
    } catch (err) {
      toast.error(err.message || 'Login failed')
      setLoading(false)
    }
  }

  return (
    <div style={styles.root}>
      <div style={styles.left}>
        <div style={styles.leftInner}>
          <div style={styles.logoArea}>
            <div style={styles.logoMark}>⚖</div>
            <span style={styles.logoText}>ClaimBridge</span>
          </div>
          <h1 style={styles.headline}>India's unified<br />MACT claims<br />platform.</h1>
          <p style={styles.sub}>
            Connecting claimants, advocates, insurers &amp; investigators in one secure workspace.
          </p>
          <div style={styles.stats}>
            {[
              { num: '4.5L', label: 'Road accidents/year' },
              { num: '₹45K Cr', label: 'Lost to fraud annually' },
              { num: '6–18mo', label: 'Avg. resolution time' },
            ].map(s => (
              <div key={s.label} style={styles.statItem}>
                <span style={styles.statNum}>{s.num}</span>
                <span style={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.right}>
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            <h2 style={styles.formTitle}>Sign in</h2>
            <p style={styles.formSub}>Access your ClaimBridge workspace</p>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>Email address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@lawfirm.in"
                style={styles.input}
                onFocus={e => e.target.style.borderColor = '#C9A84C'}
                onBlur={e => e.target.style.borderColor = '#2A2A3A'}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                style={styles.input}
                onFocus={e => e.target.style.borderColor = '#C9A84C'}
                onBlur={e => e.target.style.borderColor = '#2A2A3A'}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Signing in…' : 'Sign in →'}
            </button>
          </form>

          <p style={styles.registerLink}>
            New to ClaimBridge?{' '}
            <Link to="/register" style={styles.link}>Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

const styles = {
  root: { display: 'flex', minHeight: '100vh', fontFamily: "'Georgia', serif", background: '#0D0D14' },
  left: { flex: '1 1 55%', background: 'linear-gradient(135deg, #0D0D14 0%, #12121F 50%, #0A1020 100%)', borderRight: '1px solid #1E1E30', display: 'flex', alignItems: 'center', padding: '3rem' },
  leftInner: { maxWidth: '500px' },
  logoArea: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '3rem' },
  logoMark: { fontSize: '28px', color: '#C9A84C' },
  logoText: { fontSize: '22px', fontWeight: '700', color: '#F5F0E8' },
  headline: { fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: '400', color: '#F5F0E8', lineHeight: '1.15', margin: '0 0 1.5rem 0' },
  sub: { fontSize: '1.05rem', color: '#8888AA', lineHeight: '1.6', margin: '0 0 3rem 0', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  stats: { display: 'flex', gap: '2.5rem' },
  statItem: { display: 'flex', flexDirection: 'column', gap: '4px' },
  statNum: { fontSize: '1.4rem', fontWeight: '700', color: '#C9A84C', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  statLabel: { fontSize: '0.75rem', color: '#666680', fontFamily: "'Helvetica Neue', Arial, sans-serif", textTransform: 'uppercase', letterSpacing: '0.5px' },
  right: { flex: '1 1 45%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: '#0D0D14' },
  formCard: { width: '100%', maxWidth: '420px' },
  formHeader: { marginBottom: '2.5rem' },
  formTitle: { fontSize: '2rem', fontWeight: '400', color: '#F5F0E8', margin: '0 0 0.5rem 0' },
  formSub: { color: '#666680', fontFamily: "'Helvetica Neue', Arial, sans-serif", fontSize: '0.9rem', margin: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: '1.5rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { color: '#9999BB', fontSize: '0.82rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500' },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '14px 16px', color: '#F5F0E8', fontSize: '0.95rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", outline: 'none', transition: 'border-color 0.2s', width: '100%', boxSizing: 'border-box' },
  btn: { background: '#C9A84C', color: '#0D0D14', border: 'none', borderRadius: '8px', padding: '15px', fontSize: '1rem', fontWeight: '700', fontFamily: "'Helvetica Neue', Arial, sans-serif", cursor: 'pointer', marginTop: '0.5rem', width: '100%' },
  registerLink: { textAlign: 'center', marginTop: '2rem', color: '#666680', fontFamily: "'Helvetica Neue', Arial, sans-serif", fontSize: '0.9rem' },
  link: { color: '#C9A84C', textDecoration: 'none' },
}