// =============================================
// RESPONDENT ADVOCATE DASHBOARD
// Save as: src/pages/respondent-advocate/Dashboard.jsx
// =============================================
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { formatAmount, formatDate } from '../../utils/formatters'
import toast from 'react-hot-toast'

function GenericDashboard({ roleColor, caseBasePath, actionLabel }) {
  const { user, profile } = useAuth()
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id && profile?.role) {
      caseService.getMyCases(user.id, profile.role)
        .then(setCases)
        .catch(() => toast.error('Failed to load cases'))
        .finally(() => setLoading(false))
    }
  }, [user, profile])

  const statusMap = {
    filed: { bg: '#1A2540', color: '#4F8EF7' },
    under_investigation: { bg: '#2A2010', color: '#F0A830' },
    hearing_scheduled: { bg: '#20152A', color: '#A070E0' },
    settled: { bg: '#102018', color: '#2ECC8A' },
    rejected: { bg: '#2A1018', color: '#E84A6B' },
  }

  return (
    <DashboardLayout>
      <div style={{ maxWidth: '1000px' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: '0 0 4px 0', fontFamily: "'Georgia', serif" }}>
            My Cases
          </h1>
          <p style={{ color: '#666680', fontSize: '0.9rem', margin: 0 }}>
            {profile?.full_name} · {profile?.organization || profile?.role?.replace(/_/g, ' ')}
          </p>
        </div>

        {/* Quick stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { label: 'Total Assigned', value: cases.length, color: roleColor },
            { label: 'Active', value: cases.filter(c => !['settled', 'rejected'].includes(c.status)).length, color: '#2ECC8A' },
            { label: 'Pending Action', value: cases.filter(c => c.status === 'filed').length, color: '#F0A830' },
          ].map(s => (
            <div key={s.label} style={{ background: '#0D0D18', border: '1px solid #1A1A28', borderTop: `3px solid ${s.color}`, borderRadius: '10px', padding: '20px' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#F5F0E8', marginBottom: '4px', fontFamily: "'Georgia', serif" }}>{s.value}</div>
              <div style={{ color: '#666680', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Cases */}
        <div style={{ background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '10px', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #1A1A28' }}>
            <h2 style={{ color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: 0, fontFamily: "'Georgia', serif" }}>Assigned Cases</h2>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#666680' }}>Loading…</div>
          ) : cases.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#666680' }}>
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📭</div>
              No cases assigned to you yet.
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1.2fr 1fr 1fr 1fr 0.6fr', gap: '1rem', padding: '12px 24px', background: '#0A0A12', color: '#555570', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', borderBottom: '1px solid #1A1A28' }}>
                <span>Case No.</span><span>Location</span><span>Accident Date</span><span>Claimed</span><span>Status</span><span></span>
              </div>
              {cases.map(c => {
                const st = statusMap[c.status] || { bg: '#1A1A28', color: '#888899' }
                return (
                  <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '1.8fr 1.2fr 1fr 1fr 1fr 0.6fr', gap: '1rem', padding: '15px 24px', borderBottom: '1px solid #13131F', alignItems: 'center' }}>
                    <span style={{ color: '#C9A84C', fontSize: '0.82rem', fontFamily: "'Georgia', serif" }}>{c.mact_case_number}</span>
                    <span style={{ color: '#AAAACC', fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.accident_location}</span>
                    <span style={{ color: '#888899', fontSize: '0.83rem' }}>{formatDate(c.accident_date)}</span>
                    <span style={{ color: '#F5F0E8', fontSize: '0.85rem', fontWeight: '600' }}>{formatAmount(c.claimed_amount)}</span>
                    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.73rem', fontWeight: '600', background: st.bg, color: st.color, textTransform: 'capitalize', display: 'inline-block' }}>
                      {c.status.replace(/_/g, ' ')}
                    </span>
                    <Link to={`${caseBasePath}/${c.id}`} style={{ color: roleColor, textDecoration: 'none', fontSize: '0.82rem' }}>
                      {actionLabel} →
                    </Link>
                  </div>
                )
              })}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

export default GenericDashboard


// =============================================
// HOW TO USE THIS FILE:
//
// src/pages/respondent-advocate/Dashboard.jsx:
//   import GenericDashboard from './GenericDashboardBase' // or wherever you put this
//   export default () => <GenericDashboard roleColor="#7C5CBF" caseBasePath="/ra/case" actionLabel="View" />
//
// src/pages/insurer-advocate/Dashboard.jsx:
//   export default () => <GenericDashboard roleColor="#E8834A" caseBasePath="/ia/case" actionLabel="Review" />
//
// src/pages/investigator/Dashboard.jsx:
//   export default () => <GenericDashboard roleColor="#E84A6B" caseBasePath="/inv/case" actionLabel="Investigate" />
// =============================================