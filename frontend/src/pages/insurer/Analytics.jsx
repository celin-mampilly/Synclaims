import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { formatAmount } from '../../utils/formatters'

export default function Analytics() {
  const { user } = useAuth()
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('cases').select('*').then(({ data }) => {
      setCases(data || [])
      setLoading(false)
    })
  }, [])

  if (loading) return (
    <DashboardLayout>
      <div style={{ color: '#C9A84C', padding: '3rem', fontFamily: "'Georgia', serif" }}>Loading analytics…</div>
    </DashboardLayout>
  )

  // Compute stats
  const total = cases.length
  const totalExposure = cases.reduce((s, c) => s + (c.claimed_amount || 0), 0)
  const avgClaim = total ? totalExposure / total : 0

  const byStatus = {
    filed: cases.filter(c => c.status === 'filed').length,
    under_investigation: cases.filter(c => c.status === 'under_investigation').length,
    hearing_scheduled: cases.filter(c => c.status === 'hearing_scheduled').length,
    settled: cases.filter(c => c.status === 'settled').length,
    rejected: cases.filter(c => c.status === 'rejected').length,
  }

  const byRisk = {
    low: cases.filter(c => c.fraud_risk === 'low').length,
    medium: cases.filter(c => c.fraud_risk === 'medium').length,
    high: cases.filter(c => c.fraud_risk === 'high').length,
    pending: cases.filter(c => c.fraud_risk === 'pending').length,
  }

  // Monthly filing trend (last 6 months)
  const monthlyData = (() => {
    const months = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' })
      const count = cases.filter(c => {
        const cd = new Date(c.created_at)
        return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear()
      }).length
      const amount = cases.filter(c => {
        const cd = new Date(c.created_at)
        return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear()
      }).reduce((s, c) => s + (c.claimed_amount || 0), 0)
      months.push({ label, count, amount })
    }
    return months
  })()

  const maxCount = Math.max(...monthlyData.map(m => m.count), 1)
  const maxAmount = Math.max(...monthlyData.map(m => m.amount), 1)

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <Link to="/ins/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
            <h1 style={styles.title}>Claims Analytics</h1>
            <p style={styles.sub}>Overview of all claims · Updated now</p>
          </div>
        </div>

        {/* KPI row */}
        <div style={styles.kpiRow}>
          <KPICard label="Total Claims" value={total} icon="◉" color="#2ECC8A" />
          <KPICard label="Total Exposure" value={formatAmount(totalExposure)} icon="₹" color="#C9A84C" />
          <KPICard label="Avg. Claim Value" value={formatAmount(avgClaim)} icon="⌀" color="#4F8EF7" />
          <KPICard label="High Risk Claims" value={byRisk.high} icon="⚠" color="#E84A6B" />
          <KPICard label="Settled" value={byStatus.settled} icon="✓" color="#2ECC8A" />
          <KPICard label="Pending AI Review" value={byRisk.pending} icon="◷" color="#F0A830" />
        </div>

        <div style={styles.chartsGrid}>
          {/* Status distribution */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Claims by Status</h2>
            <div style={styles.donutWrap}>
              <DonutChart
                segments={[
                  { label: 'Filed', value: byStatus.filed, color: '#4F8EF7' },
                  { label: 'Investigating', value: byStatus.under_investigation, color: '#F0A830' },
                  { label: 'Hearing', value: byStatus.hearing_scheduled, color: '#A070E0' },
                  { label: 'Settled', value: byStatus.settled, color: '#2ECC8A' },
                  { label: 'Rejected', value: byStatus.rejected, color: '#E84A6B' },
                ]}
                total={total}
              />
            </div>
          </div>

          {/* Risk distribution */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Fraud Risk Distribution</h2>
            <div style={styles.riskBars}>
              {[
                { label: 'Low Risk', value: byRisk.low, color: '#2ECC8A', bg: '#102018' },
                { label: 'Medium Risk', value: byRisk.medium, color: '#F0A830', bg: '#2A2010' },
                { label: 'High Risk', value: byRisk.high, color: '#E84A6B', bg: '#2A1018' },
                { label: 'Pending AI', value: byRisk.pending, color: '#888899', bg: '#1A1A28' },
              ].map(item => (
                <div key={item.label} style={styles.riskBarItem}>
                  <div style={styles.riskBarHeader}>
                    <span style={styles.riskBarLabel}>{item.label}</span>
                    <span style={{ ...styles.riskBarCount, color: item.color }}>{item.value}</span>
                  </div>
                  <div style={styles.riskBarTrack}>
                    <div style={{
                      ...styles.riskBarFill,
                      width: total ? `${(item.value / total) * 100}%` : '0%',
                      background: item.color,
                    }} />
                  </div>
                  <div style={styles.riskBarPct}>
                    {total ? Math.round((item.value / total) * 100) : 0}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly trend — claim count */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Monthly Filing Trend</h2>
            <div style={styles.barChart}>
              {monthlyData.map((m, i) => (
                <div key={i} style={styles.barCol}>
                  <div style={styles.barColInner}>
                    <div
                      style={{
                        ...styles.bar,
                        height: `${(m.count / maxCount) * 100}%`,
                        background: m.count > 0 ? 'linear-gradient(180deg, #4F8EF7, #1A2540)' : '#1A1A28',
                      }}
                    />
                  </div>
                  <div style={styles.barValue}>{m.count}</div>
                  <div style={styles.barLabel}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly exposure */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Monthly Exposure (₹)</h2>
            <div style={styles.barChart}>
              {monthlyData.map((m, i) => (
                <div key={i} style={styles.barCol}>
                  <div style={styles.barColInner}>
                    <div
                      style={{
                        ...styles.bar,
                        height: `${(m.amount / maxAmount) * 100}%`,
                        background: m.amount > 0 ? 'linear-gradient(180deg, #C9A84C, #1A1510)' : '#1A1A28',
                      }}
                    />
                  </div>
                  <div style={{ ...styles.barValue, color: '#C9A84C', fontSize: '0.72rem' }}>
                    {m.amount > 0 ? `₹${(m.amount / 1000).toFixed(0)}K` : '—'}
                  </div>
                  <div style={styles.barLabel}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Status pipeline */}
          <div style={{ ...styles.card, gridColumn: '1 / -1' }}>
            <h2 style={styles.cardTitle}>Claims Pipeline</h2>
            <div style={styles.pipeline}>
              {[
                { label: 'Filed', count: byStatus.filed, color: '#4F8EF7', icon: '📋' },
                { label: 'Under Investigation', count: byStatus.under_investigation, color: '#F0A830', icon: '🔍' },
                { label: 'Hearing Scheduled', count: byStatus.hearing_scheduled, color: '#A070E0', icon: '⚖' },
                { label: 'Settled', count: byStatus.settled, color: '#2ECC8A', icon: '✅' },
                { label: 'Rejected', count: byStatus.rejected, color: '#E84A6B', icon: '❌' },
              ].map((stage, i) => (
                <div key={stage.label} style={styles.pipelineStage}>
                  <div style={{ ...styles.pipelineBox, borderColor: stage.color + '44', background: stage.color + '11' }}>
                    <div style={styles.pipelineIcon}>{stage.icon}</div>
                    <div style={{ ...styles.pipelineCount, color: stage.color }}>{stage.count}</div>
                    <div style={styles.pipelineLabel}>{stage.label}</div>
                    <div style={styles.pipelinePct}>
                      {total ? Math.round((stage.count / total) * 100) : 0}%
                    </div>
                  </div>
                  {i < 4 && (
                    <div style={styles.pipelineArrow}>→</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent cases table */}
          {cases.length > 0 && (
            <div style={{ ...styles.card, gridColumn: '1 / -1' }}>
              <h2 style={styles.cardTitle}>Recent Cases</h2>
              <div style={styles.tableHeader}>
                <span>Case No.</span>
                <span>Location</span>
                <span>Claimed</span>
                <span>Status</span>
                <span>Risk</span>
                <span>Filed</span>
              </div>
              {cases.slice(0, 10).map(c => {
                const statusColors = {
                  filed: '#4F8EF7', under_investigation: '#F0A830',
                  hearing_scheduled: '#A070E0', settled: '#2ECC8A', rejected: '#E84A6B'
                }
                const riskColors = { low: '#2ECC8A', medium: '#F0A830', high: '#E84A6B', pending: '#888899' }
                return (
                  <div key={c.id} style={styles.tableRow}>
                    <span style={{ color: '#C9A84C', fontSize: '0.82rem', fontFamily: "'Georgia', serif" }}>
                      {c.mact_case_number}
                    </span>
                    <span style={{ color: '#AAAACC', fontSize: '0.83rem' }}>{c.accident_location}</span>
                    <span style={{ color: '#F5F0E8', fontSize: '0.83rem', fontWeight: '600' }}>
                      {formatAmount(c.claimed_amount)}
                    </span>
                    <span style={{
                      color: statusColors[c.status] || '#888899',
                      fontSize: '0.78rem',
                      fontWeight: '600',
                      textTransform: 'capitalize',
                    }}>
                      {c.status.replace(/_/g, ' ')}
                    </span>
                    <span style={{
                      color: riskColors[c.fraud_risk] || '#888899',
                      fontSize: '0.78rem',
                      fontWeight: '600',
                      textTransform: 'capitalize',
                    }}>
                      {c.fraud_risk}
                    </span>
                    <span style={{ color: '#555570', fontSize: '0.78rem' }}>
                      {new Date(c.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

function KPICard({ label, value, icon, color }) {
  return (
    <div style={{ ...styles.kpiCard, borderTop: `3px solid ${color}` }}>
      <div style={{ color, fontSize: '18px', marginBottom: '8px' }}>{icon}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#F5F0E8', marginBottom: '4px', fontFamily: "'Georgia', serif" }}>
        {value}
      </div>
      <div style={{ color: '#666680', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
        {label}
      </div>
    </div>
  )
}

function DonutChart({ segments, total }) {
  if (total === 0) return (
    <div style={{ textAlign: 'center', padding: '2rem', color: '#555570' }}>No data yet</div>
  )

  const size = 180
  const cx = size / 2
  const cy = size / 2
  const r = 65
  const innerR = 42

  let cumAngle = -90
  const arcs = segments.filter(s => s.value > 0).map(seg => {
    const angle = (seg.value / total) * 360
    const startAngle = cumAngle
    cumAngle += angle
    const endAngle = cumAngle
    const startRad = (startAngle * Math.PI) / 180
    const endRad = (endAngle * Math.PI) / 180
    const x1 = cx + r * Math.cos(startRad)
    const y1 = cy + r * Math.sin(startRad)
    const x2 = cx + r * Math.cos(endRad)
    const y2 = cy + r * Math.sin(endRad)
    const ix1 = cx + innerR * Math.cos(endRad)
    const iy1 = cy + innerR * Math.sin(endRad)
    const ix2 = cx + innerR * Math.cos(startRad)
    const iy2 = cy + innerR * Math.sin(startRad)
    const largeArc = angle > 180 ? 1 : 0
    const path = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`
    return { ...seg, path, angle }
  })

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
      <svg width={size} height={size} style={{ flexShrink: 0 }}>
        {arcs.map((arc, i) => (
          <path key={i} d={arc.path} fill={arc.color} opacity="0.9" />
        ))}
        <text x={cx} y={cy - 8} textAnchor="middle" fill="#F5F0E8" fontSize="22" fontWeight="700" fontFamily="Georgia, serif">
          {total}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="#666680" fontSize="10" fontFamily="Helvetica Neue, Arial, sans-serif">
          TOTAL
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
        {segments.map(seg => (
          <div key={seg.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: seg.color, flexShrink: 0 }} />
            <span style={{ color: '#888899', fontSize: '0.8rem', flex: 1 }}>{seg.label}</span>
            <span style={{ color: seg.color, fontSize: '0.85rem', fontWeight: '700' }}>{seg.value}</span>
            <span style={{ color: '#444460', fontSize: '0.75rem', width: '36px', textAlign: 'right' }}>
              {total ? Math.round((seg.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  root: { maxWidth: '1200px' },
  header: { marginBottom: '2rem' },
  backLink: { color: '#666680', textDecoration: 'none', fontSize: '0.85rem', display: 'block', marginBottom: '8px' },
  title: { fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: '0 0 4px 0', fontFamily: "'Georgia', serif" },
  sub: { color: '#666680', fontSize: '0.88rem', margin: 0 },
  kpiRow: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem', marginBottom: '1.5rem' },
  kpiCard: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '10px', padding: '18px' },
  chartsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '24px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  donutWrap: { display: 'flex', justifyContent: 'center' },
  riskBars: { display: 'flex', flexDirection: 'column', gap: '16px' },
  riskBarItem: { display: 'flex', flexDirection: 'column', gap: '6px' },
  riskBarHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  riskBarLabel: { color: '#888899', fontSize: '0.83rem' },
  riskBarCount: { fontSize: '0.9rem', fontWeight: '700' },
  riskBarTrack: { height: '8px', background: '#0A0A12', borderRadius: '4px', overflow: 'hidden' },
  riskBarFill: { height: '100%', borderRadius: '4px', transition: 'width 0.6s ease' },
  riskBarPct: { color: '#444460', fontSize: '0.75rem', textAlign: 'right' },
  barChart: { display: 'flex', gap: '8px', alignItems: 'flex-end', height: '160px', paddingBottom: '4px' },
  barCol: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%' },
  barColInner: { flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end' },
  bar: { width: '100%', borderRadius: '4px 4px 0 0', minHeight: '4px', transition: 'height 0.5s ease' },
  barValue: { color: '#F5F0E8', fontSize: '0.78rem', fontWeight: '600' },
  barLabel: { color: '#555570', fontSize: '0.7rem', textAlign: 'center' },
  pipeline: { display: 'flex', alignItems: 'center', gap: '0', overflowX: 'auto', paddingBottom: '8px' },
  pipelineStage: { display: 'flex', alignItems: 'center', flex: 1, minWidth: '120px' },
  pipelineBox: { flex: 1, border: '1px solid', borderRadius: '10px', padding: '16px 12px', textAlign: 'center' },
  pipelineIcon: { fontSize: '20px', marginBottom: '6px' },
  pipelineCount: { fontSize: '1.8rem', fontWeight: '700', fontFamily: "'Georgia', serif", marginBottom: '2px' },
  pipelineLabel: { color: '#888899', fontSize: '0.75rem', marginBottom: '4px' },
  pipelinePct: { color: '#444460', fontSize: '0.72rem' },
  pipelineArrow: { color: '#2A2A3A', fontSize: '1.2rem', padding: '0 8px', flexShrink: 0 },
  tableHeader: { display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1.2fr 0.8fr 0.8fr', gap: '1rem', padding: '10px 16px', background: '#0A0A12', borderRadius: '6px', color: '#555570', fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' },
  tableRow: { display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1.2fr 0.8fr 0.8fr', gap: '1rem', padding: '12px 16px', borderBottom: '1px solid #0F0F1A', alignItems: 'center' },
}