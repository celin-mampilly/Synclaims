import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { formatAmount, formatDate } from '../../utils/formatters'
import toast from 'react-hot-toast'


export default function INSDashboard() {
  const { user, profile } = useAuth()
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (user?.id && profile?.role) {
      caseService.getMyCases(user.id, profile.role)
        .then(setCases)
        .catch(() => toast.error('Failed to load cases'))
        .finally(() => setLoading(false))
    }
  }, [user, profile])

  const filtered = filter === 'all' ? cases : cases.filter(c =>
    filter === 'high_risk' ? c.fraud_risk === 'high' :
    filter === 'pending' ? c.fraud_risk === 'pending' :
    c.status === filter
  )

  const stats = {
    total: cases.length,
    highRisk: cases.filter(c => c.fraud_risk === 'high').length,
    pendingReview: cases.filter(c => c.fraud_risk === 'pending').length,
    totalExposure: cases.reduce((s, c) => s + (c.claimed_amount || 0), 0),
  }

  return (
    <DashboardLayout>
      <div style={styles.root}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.greeting}>Claims Overview</h1>
            <p style={styles.sub}>{profile?.organization || 'Insurance Dashboard'}</p>
          </div>
          <Link to="/ins/analytics" style={styles.analyticsBtn}>▦ Analytics</Link>
        </div>

        {/* Stats */}
        <div style={styles.statsRow}>
          <StatCard label="Total Claims" value={stats.total} color="#2ECC8A" icon="◉" />
          <StatCard label="High Risk" value={stats.highRisk} color="#E84A6B" icon="⚠" />
          <StatCard label="Pending AI Review" value={stats.pendingReview} color="#F0A830" icon="◷" />
          <StatCard label="Total Exposure" value={formatAmount(stats.totalExposure)} color="#C9A84C" icon="₹" isAmount />
        </div>

        {/* Risk breakdown bar */}
        {cases.length > 0 && (
          <div style={styles.riskBar}>
            <div style={styles.riskBarLabel}>Fraud Risk Distribution</div>
            <div style={styles.riskBarTrack}>
              {['low', 'medium', 'high', 'pending'].map(risk => {
                const count = cases.filter(c => c.fraud_risk === risk).length
                const pct = (count / cases.length) * 100
                const colors = { low: '#2ECC8A', medium: '#F0A830', high: '#E84A6B', pending: '#555570' }
                return pct > 0 ? (
                  <div
                    key={risk}
                    style={{ ...styles.riskSegment, width: `${pct}%`, background: colors[risk] }}
                    title={`${risk}: ${count} cases`}
                  />
                ) : null
              })}
            </div>
            <div style={styles.riskLegend}>
              {['low', 'medium', 'high', 'pending'].map(risk => {
                const count = cases.filter(c => c.fraud_risk === risk).length
                const colors = { low: '#2ECC8A', medium: '#F0A830', high: '#E84A6B', pending: '#555570' }
                return (
                  <div key={risk} style={styles.legendItem}>
                    <div style={{ ...styles.legendDot, background: colors[risk] }} />
                    <span style={styles.legendText}>{risk} ({count})</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Cases */}
        <div style={styles.tableSection}>
          <div style={styles.tableTop}>
            <h2 style={styles.sectionTitle}>All Claims</h2>
            <div style={styles.filters}>
              {[
                { key: 'all', label: 'All' },
                { key: 'high_risk', label: '⚠ High Risk' },
                { key: 'pending', label: '◷ Pending AI' },
                { key: 'filed', label: 'Filed' },
                { key: 'under_investigation', label: 'Investigating' },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  style={{
                    ...styles.filterBtn,
                    ...(filter === f.key ? styles.filterBtnActive : {})
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={styles.empty}>Loading claims…</div>
          ) : filtered.length === 0 ? (
            <div style={styles.empty}>No cases match this filter.</div>
          ) : (
            <>
              <div style={styles.tableHeader}>
                <span>Case No.</span>
                <span>Location</span>
                <span>Date</span>
                <span>Claimed</span>
                <span>Status</span>
                <span>AI Risk</span>
                <span>Actions</span>
              </div>
              {filtered.map(c => (
                <div key={c.id} style={styles.tableRow}>
                  <span style={styles.caseNum}>{c.mact_case_number}</span>
                  <span style={styles.cell}>{c.accident_location}</span>
                  <span style={styles.cellMuted}>{formatDate(c.accident_date)}</span>
                  <span style={styles.cellBold}>{formatAmount(c.claimed_amount)}</span>
                  <StatusBadge status={c.status} />
                  <RiskBadge risk={c.fraud_risk} />
                  <div style={styles.actions}>
                    <Link to={`/ins/case/${c.id}`} style={styles.actionBtn}>View</Link>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

function StatCard({ label, value, color, icon, isAmount }) {
  return (
    <div style={{ ...styles.statCard, borderTop: `3px solid ${color}` }}>
      <div style={{ color, fontSize: '20px', marginBottom: '10px' }}>{icon}</div>
      <div style={{ fontSize: '1.6rem', fontWeight: '700', color: isAmount ? color : '#F5F0E8', marginBottom: '4px', fontFamily: "'Georgia', serif" }}>{value}</div>
      <div style={{ color: '#666680', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{label}</div>
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = {
    filed: { bg: '#1A2540', color: '#4F8EF7' },
    under_investigation: { bg: '#2A2010', color: '#F0A830' },
    hearing_scheduled: { bg: '#20152A', color: '#A070E0' },
    settled: { bg: '#102018', color: '#2ECC8A' },
    rejected: { bg: '#2A1018', color: '#E84A6B' },
  }[status] || { bg: '#1A1A28', color: '#888899' }
  return (
    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.73rem', fontWeight: '600', background: styles.bg, color: styles.color, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

function RiskBadge({ risk }) {
  const map = {
    low: { bg: '#102018', color: '#2ECC8A' },
    medium: { bg: '#2A2010', color: '#F0A830' },
    high: { bg: '#2A1018', color: '#E84A6B' },
    pending: { bg: '#1A1A28', color: '#888899' },
  }[risk] || { bg: '#1A1A28', color: '#888899' }
  return (
    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.73rem', fontWeight: '600', background: map.bg, color: map.color, textTransform: 'capitalize' }}>
      {risk}
    </span>
  )
}

const styles = {
  root: { maxWidth: '1100px' },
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
  sub: { color: '#666680', fontSize: '0.9rem', margin: 0 },
  analyticsBtn: {
    background: '#13131F',
    border: '1px solid #2A2A3A',
    color: '#AAAACC',
    textDecoration: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '0.85rem',
    fontWeight: '500',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  statCard: {
    background: '#0D0D18',
    border: '1px solid #1A1A28',
    borderRadius: '10px',
    padding: '20px',
  },
  riskBar: {
    background: '#0D0D18',
    border: '1px solid #1A1A28',
    borderRadius: '10px',
    padding: '16px 20px',
    marginBottom: '1.5rem',
  },
  riskBarLabel: {
    color: '#888899',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    marginBottom: '10px',
  },
  riskBarTrack: {
    display: 'flex',
    height: '8px',
    borderRadius: '4px',
    overflow: 'hidden',
    marginBottom: '10px',
    gap: '2px',
  },
  riskSegment: {
    borderRadius: '2px',
    transition: 'width 0.3s',
  },
  riskLegend: {
    display: 'flex',
    gap: '1.5rem',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  legendDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  legendText: {
    color: '#888899',
    fontSize: '0.78rem',
    textTransform: 'capitalize',
  },
  tableSection: {
    background: '#0D0D18',
    border: '1px solid #1A1A28',
    borderRadius: '10px',
    overflow: 'hidden',
  },
  tableTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    borderBottom: '1px solid #1A1A28',
  },
  sectionTitle: {
    color: '#F5F0E8',
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0,
    fontFamily: "'Georgia', serif",
  },
  filters: {
    display: 'flex',
    gap: '8px',
  },
  filterBtn: {
    background: 'transparent',
    border: '1px solid #2A2A3A',
    borderRadius: '6px',
    color: '#666680',
    padding: '6px 12px',
    fontSize: '0.78rem',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  filterBtnActive: {
    background: '#1A2540',
    borderColor: '#4F8EF7',
    color: '#4F8EF7',
  },
  tableHeader: {
    display: 'grid',
    gridTemplateColumns: '1.8fr 1.2fr 0.9fr 1fr 1fr 0.8fr 0.7fr',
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
    gridTemplateColumns: '1.8fr 1.2fr 0.9fr 1fr 1fr 0.8fr 0.7fr',
    gap: '1rem',
    padding: '15px 24px',
    borderBottom: '1px solid #13131F',
    alignItems: 'center',
  },
  caseNum: { color: '#C9A84C', fontSize: '0.82rem', fontFamily: "'Georgia', serif" },
  cell: { color: '#AAAACC', fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  cellMuted: { color: '#888899', fontSize: '0.83rem' },
  cellBold: { color: '#F5F0E8', fontSize: '0.85rem', fontWeight: '600' },
  actions: { display: 'flex', gap: '8px' },
  actionBtn: {
    color: '#4F8EF7',
    textDecoration: 'none',
    fontSize: '0.82rem',
    padding: '4px 10px',
    border: '1px solid #1A2540',
    borderRadius: '4px',
    background: '#0D1520',
  },
  empty: { padding: '3rem', textAlign: 'center', color: '#666680' },
}