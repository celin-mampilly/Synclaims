// CA DASHBOARD v2
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { formatAmount, formatDate, formatCaseId, STATUS_COLORS, RISK_COLORS } from '../../utils/formatters'
import toast from 'react-hot-toast'

export default function CADashboard() {
  const { user, profile } = useAuth()
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id && profile?.role) {
      caseService.getMyCases(user.id, profile.role)
        .then(setCases)
        .catch(err => toast.error('Failed to load cases'))
        .finally(() => setLoading(false))
    }
  }, [user, profile])

  const stats = {
    total: cases.length,
    active: cases.filter(c => !['settled', 'rejected'].includes(c.status)).length,
    highRisk: cases.filter(c => c.fraud_risk === 'high').length,
    totalClaimed: cases.reduce((s, c) => s + (c.claimed_amount || 0), 0),
  }

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.greeting}>Good day, {profile?.full_name?.split(' ')[0]}.</h1>
            <p style={styles.subGreeting}>Here's a summary of your active MACT cases.</p>
          </div>
          <Link to="/ca/file-claim" style={styles.newCaseBtn}>
            + File New Claim
          </Link>
        </div>

        {/* Stats row */}
        <div style={styles.statsRow}>
          <StatCard label="Total Cases" value={stats.total} color="#4F8EF7" icon="◉" />
          <StatCard label="Active Cases" value={stats.active} color="#2ECC8A" icon="▶" />
          <StatCard label="High Risk Flags" value={stats.highRisk} color="#E84A6B" icon="⚠" />
          <StatCard label="Total Claimed" value={formatAmount(stats.totalClaimed)} color="#C9A84C" icon="₹" isAmount />
        </div>

        {/* Cases table */}
        <div style={styles.tableSection}>
          <h2 style={styles.sectionTitle}>My Cases</h2>

          {loading ? (
            <div style={styles.emptyState}>Loading cases…</div>
          ) : cases.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📂</div>
              <div style={styles.emptyText}>No cases filed yet.</div>
              <Link to="/ca/file-claim" style={styles.emptyLink}>File your first claim →</Link>
            </div>
          ) : (
            <div style={styles.table}>
              <div style={styles.tableHeader}>
                <span>Case No.</span>
                <span>Location</span>
                <span>Accident Date</span>
                <span>Claimed Amount</span>
                <span>Status</span>
                <span>Fraud Risk</span>
                <span></span>
              </div>
              {cases.map(c => (
                <div key={c.id} style={styles.tableRow}>
                  <span style={styles.caseNum}>{c.mact_case_number || formatCaseId(c.id)}</span>
                  <span style={styles.location}>{c.accident_location}</span>
                  <span style={styles.date}>{formatDate(c.accident_date)}</span>
                  <span style={styles.amount}>{formatAmount(c.claimed_amount)}</span>
                  <span>
                    <span style={{ ...styles.badge, ...getStatusStyle(c.status) }}>
                      {c.status.replace(/_/g, ' ')}
                    </span>
                  </span>
                  <span>
                    <span style={{ ...styles.badge, ...getRiskStyle(c.fraud_risk) }}>
                      {c.fraud_risk}
                    </span>
                  </span>
                  <Link to={`/ca/case/${c.id}`} style={styles.viewLink}>View →</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

function StatCard({ label, value, color, icon, isAmount }) {
  return (
    <div style={{ ...styles.statCard, borderTop: `3px solid ${color}` }}>
      <div style={{ ...styles.statIcon, color }}>{icon}</div>
      <div style={{ ...styles.statValue, color: isAmount ? color : '#F5F0E8' }}>{value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  )
}

function getStatusStyle(status) {
  const map = {
    filed: { background: '#1A2540', color: '#4F8EF7' },
    under_investigation: { background: '#2A2010', color: '#F0A830' },
    hearing_scheduled: { background: '#20152A', color: '#A070E0' },
    settled: { background: '#102018', color: '#2ECC8A' },
    rejected: { background: '#2A1018', color: '#E84A6B' },
  }
  return map[status] || { background: '#1A1A28', color: '#888899' }
}

function getRiskStyle(risk) {
  const map = {
    low: { background: '#102018', color: '#2ECC8A' },
    medium: { background: '#2A2010', color: '#F0A830' },
    high: { background: '#2A1018', color: '#E84A6B' },
    pending: { background: '#1A1A28', color: '#888899' },
  }
  return map[risk] || { background: '#1A1A28', color: '#888899' }
}

const styles = {
  root: {
    maxWidth: '1100px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '2rem',
  },
  greeting: {
    fontSize: '1.9rem',
    fontWeight: '400',
    color: '#F5F0E8',
    margin: '0 0 4px 0',
    fontFamily: "'Georgia', serif",
  },
  subGreeting: {
    color: '#666680',
    fontSize: '0.9rem',
    margin: 0,
  },
  newCaseBtn: {
    background: '#C9A84C',
    color: '#0D0D18',
    textDecoration: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '0.88rem',
    letterSpacing: '0.3px',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1rem',
    marginBottom: '2rem',
  },
  statCard: {
    background: '#0D0D18',
    border: '1px solid #1A1A28',
    borderRadius: '10px',
    padding: '20px',
  },
  statIcon: {
    fontSize: '20px',
    marginBottom: '10px',
  },
  statValue: {
    fontSize: '1.6rem',
    fontWeight: '700',
    marginBottom: '4px',
    fontFamily: "'Georgia', serif",
  },
  statLabel: {
    color: '#666680',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
  },
  tableSection: {
    background: '#0D0D18',
    border: '1px solid #1A1A28',
    borderRadius: '10px',
    overflow: 'hidden',
  },
  sectionTitle: {
    color: '#F5F0E8',
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0,
    padding: '20px 24px',
    borderBottom: '1px solid #1A1A28',
    fontFamily: "'Georgia', serif",
  },
  tableHeader: {
    display: 'grid',
    gridTemplateColumns: '1.8fr 1.2fr 1.1fr 1.1fr 1fr 0.8fr 0.5fr',
    gap: '1rem',
    padding: '12px 24px',
    background: '#0A0A12',
    color: '#555570',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    borderBottom: '1px solid #1A1A28',
  },
  tableRow: {
    display: 'grid',
    gridTemplateColumns: '1.8fr 1.2fr 1.1fr 1.1fr 1fr 0.8fr 0.5fr',
    gap: '1rem',
    padding: '16px 24px',
    borderBottom: '1px solid #13131F',
    alignItems: 'center',
    transition: 'background 0.1s',
  },
  caseNum: {
    color: '#C9A84C',
    fontSize: '0.82rem',
    fontFamily: "'Georgia', serif",
  },
  location: {
    color: '#AAAACC',
    fontSize: '0.85rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  date: {
    color: '#888899',
    fontSize: '0.83rem',
  },
  amount: {
    color: '#F5F0E8',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  badge: {
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '0.73rem',
    fontWeight: '600',
    textTransform: 'capitalize',
    whiteSpace: 'nowrap',
  },
  viewLink: {
    color: '#4F8EF7',
    textDecoration: 'none',
    fontSize: '0.82rem',
  },
  emptyState: {
    textAlign: 'center',
    padding: '4rem 2rem',
    color: '#666680',
    fontSize: '0.9rem',
  },
  emptyIcon: {
    fontSize: '2.5rem',
    marginBottom: '12px',
  },
  emptyText: {
    color: '#888899',
    marginBottom: '12px',
    fontSize: '1rem',
  },
  emptyLink: {
    color: '#C9A84C',
    textDecoration: 'none',
    fontSize: '0.9rem',
  },
}