import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const ROLES = [
  { value: 'claimant_advocate', label: "Claimant's Advocate" },
  { value: 'respondent_advocate', label: "Respondent's Advocate" },
  { value: 'insurer', label: 'Insurance Company' },
  { value: 'insurer_advocate', label: "Insurer's Advocate" },
  { value: 'investigator', label: 'Investigator' },
]

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '', email: '', password: '',
    role: '', organization: '', bar_number: ''
  })
  const [loading, setLoading] = useState(false)

  const needsBarNumber = ['claimant_advocate', 'respondent_advocate', 'insurer_advocate'].includes(form.role)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.role) { toast.error('Please select your role'); return }
    setLoading(true)
    try {
      await register(form)
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div style={styles.root}>
      <div style={styles.left}>
        <div style={styles.leftInner}>
          <Link to="/" style={styles.logoArea}>
            <div style={styles.logoMark}>⚖</div>
            <span style={styles.logoText}>ClaimBridge</span>
          </Link>
          <h1 style={styles.headline}>Join the<br />digital MACT<br />ecosystem.</h1>
          <p style={styles.sub}>
            Register once. Access every case, document, and hearing in real time — no physical visits needed.
          </p>
          <div style={styles.roleList}>
            {ROLES.map(r => (
              <div
                key={r.value}
                style={{
                  ...styles.roleChip,
                  ...(form.role === r.value ? styles.roleChipActive : {})
                }}
                onClick={() => setForm(f => ({ ...f, role: r.value }))}
              >
                {r.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.right}>
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            <h2 style={styles.formTitle}>Create account</h2>
            <p style={styles.formSub}>All fields required unless marked optional</p>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <Field label="Full Name" type="text" value={form.full_name} onChange={set('full_name')} placeholder="Advocate Priya Sharma" />
            <Field label="Email Address" type="email" value={form.email} onChange={set('email')} placeholder="priya@lawfirm.in" />
            <Field label="Password" type="password" value={form.password} onChange={set('password')} placeholder="Min. 8 characters" />

            <div style={styles.field}>
              <label style={styles.label}>Your Role</label>
              <select
                required
                value={form.role}
                onChange={set('role')}
                style={styles.input}
                onFocus={e => e.target.style.borderColor = '#C9A84C'}
                onBlur={e => e.target.style.borderColor = '#2A2A3A'}
              >
                <option value="">Select your role…</option>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            <Field
              label="Organization / Law Firm (Optional)"
              type="text"
              value={form.organization}
              onChange={set('organization')}
              placeholder="e.g. M/s Sharma & Associates"
            />

            {needsBarNumber && (
              <Field
                label="Bar Council Number"
                type="text"
                value={form.bar_number}
                onChange={set('bar_number')}
                placeholder="e.g. KAR/1234/2018"
              />
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
              onMouseEnter={e => !loading && (e.target.style.background = '#B8962E')}
              onMouseLeave={e => !loading && (e.target.style.background = '#C9A84C')}
            >
              {loading ? 'Creating account…' : 'Create account →'}
            </button>
          </form>

          <p style={styles.loginLink}>
            Already registered?{' '}
            <Link to="/login" style={styles.link}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function Field({ label, type, value, onChange, placeholder }) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={styles.input}
        onFocus={e => e.target.style.borderColor = '#C9A84C'}
        onBlur={e => e.target.style.borderColor = '#2A2A3A'}
      />
    </div>
  )
}

const styles = {
  root: {
    display: 'flex',
    minHeight: '100vh',
    fontFamily: "'Georgia', 'Times New Roman', serif",
    background: '#0D0D14',
  },
  left: {
    flex: '1 1 45%',
    background: 'linear-gradient(135deg, #0D0D14 0%, #12121F 50%, #0A1020 100%)',
    borderRight: '1px solid #1E1E30',
    display: 'flex',
    alignItems: 'center',
    padding: '3rem',
  },
  leftInner: { maxWidth: '420px' },
  logoArea: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '3rem',
    textDecoration: 'none',
  },
  logoMark: { fontSize: '28px', color: '#C9A84C' },
  logoText: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#F5F0E8',
    letterSpacing: '0.5px',
  },
  headline: {
    fontSize: 'clamp(1.8rem, 3vw, 2.8rem)',
    fontWeight: '400',
    color: '#F5F0E8',
    lineHeight: '1.15',
    margin: '0 0 1.5rem 0',
  },
  sub: {
    fontSize: '0.95rem',
    color: '#8888AA',
    lineHeight: '1.7',
    margin: '0 0 2rem 0',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    fontWeight: '300',
  },
  roleList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  roleChip: {
    padding: '10px 16px',
    border: '1px solid #2A2A3A',
    borderRadius: '8px',
    color: '#666680',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  roleChipActive: {
    border: '1px solid #C9A84C',
    color: '#C9A84C',
    background: 'rgba(201,168,76,0.08)',
  },
  right: {
    flex: '1 1 55%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    overflowY: 'auto',
  },
  formCard: {
    width: '100%',
    maxWidth: '460px',
    padding: '1rem 0',
  },
  formHeader: { marginBottom: '2rem' },
  formTitle: {
    fontSize: '1.8rem',
    fontWeight: '400',
    color: '#F5F0E8',
    margin: '0 0 0.5rem 0',
  },
  formSub: {
    color: '#666680',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    fontSize: '0.85rem',
    margin: 0,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    color: '#9999BB',
    fontSize: '0.78rem',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    fontWeight: '500',
  },
  input: {
    background: '#13131F',
    border: '1px solid #2A2A3A',
    borderRadius: '8px',
    padding: '13px 16px',
    color: '#F5F0E8',
    fontSize: '0.92rem',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    outline: 'none',
    transition: 'border-color 0.2s',
    width: '100%',
    boxSizing: 'border-box',
  },
  btn: {
    background: '#C9A84C',
    color: '#0D0D14',
    border: 'none',
    borderRadius: '8px',
    padding: '15px',
    fontSize: '1rem',
    fontWeight: '700',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    cursor: 'pointer',
    transition: 'background 0.2s',
    marginTop: '0.5rem',
  },
  loginLink: {
    textAlign: 'center',
    marginTop: '1.5rem',
    color: '#666680',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    fontSize: '0.9rem',
  },
  link: { color: '#C9A84C', textDecoration: 'none' },
}