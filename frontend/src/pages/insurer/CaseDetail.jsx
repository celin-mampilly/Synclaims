import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { documentService } from '../../services/documentService'
import { supabase } from '../../lib/supabase'
import { formatAmount, formatDate } from '../../utils/formatters'
import toast from 'react-hot-toast'

const STATUS_CONFIG = {
  filed: { bg: '#1A2540', color: '#4F8EF7', label: 'Filed' },
  under_investigation: { bg: '#2A2010', color: '#F0A830', label: 'Under Investigation' },
  hearing_scheduled: { bg: '#20152A', color: '#A070E0', label: 'Hearing Scheduled' },
  settled: { bg: '#102018', color: '#2ECC8A', label: 'Settled' },
  rejected: { bg: '#2A1018', color: '#E84A6B', label: 'Rejected' },
}

const RISK_CONFIG = {
  low: { bg: '#102018', color: '#2ECC8A' },
  medium: { bg: '#2A2010', color: '#F0A830' },
  high: { bg: '#2A1018', color: '#E84A6B' },
  pending: { bg: '#1A1A28', color: '#888899' },
}

const DOCUMENT_TYPES = [
  { value: 'fir', label: 'FIR Copy' },
  { value: 'medical_bills', label: 'Medical Bills' },
  { value: 'hospital_records', label: 'Hospital Records' },
  { value: 'injury_photos', label: 'Injury Photos' },
  { value: 'rc_book', label: 'RC Book' },
  { value: 'driving_licence', label: 'Driving Licence' },
  { value: 'insurance_policy', label: 'Insurance Policy' },
  { value: 'vakalathnama', label: 'Vakalathnama' },
  { value: 'investigation_report', label: 'Investigation Report' },
  { value: 'return_statement', label: 'Return Statement' },
  { value: 'other', label: 'Other' },
]

export default function INSCase() {
  const { id } = useParams()
  const { user } = useAuth()
  const [caseData, setCaseData] = useState(null)
  const [documents, setDocuments] = useState([])
  const [advocates, setAdvocates] = useState([])
  const [investigators, setInvestigators] = useState([])
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)
  const [assignForm, setAssignForm] = useState({ insurer_advocate_id: '', investigator_id: '' })
  const [fraudReport, setFraudReport] = useState(null)
  const [runningAI, setRunningAI] = useState(false)
  const [activeTab, setActiveTab] = useState('details')
  const [hearingDate, setHearingDate] = useState('')
  const [settingHearing, setSettingHearing] = useState(false)

  useEffect(() => { loadAll() }, [id])

  const loadAll = async () => {
    try {
      const [c, docs, advs, invs] = await Promise.all([
        caseService.getCaseById(id),
        documentService.getCaseDocuments(id),
        supabase.from('profiles').select('id, full_name, organization').eq('role', 'insurer_advocate').then(r => r.data || []),
        supabase.from('profiles').select('id, full_name, organization').eq('role', 'investigator').then(r => r.data || []),
      ])
      setCaseData(c)
      setDocuments(docs)
      setAdvocates(advs)
      setInvestigators(invs)
      setAssignForm({
        insurer_advocate_id: c.insurer_advocate_id || '',
        investigator_id: c.investigator_id || '',
      })
      const { data: fr } = await supabase.from('fraud_reports').select('*').eq('case_id', id).order('created_at', { ascending: false }).limit(1).single()
      if (fr) setFraudReport(fr)
    } catch (err) {
      toast.error('Failed to load case')
    } finally {
      setLoading(false)
    }
  }

  const handleAssign = async () => {
    setAssigning(true)
    try {
      const payload = {}
      if (assignForm.insurer_advocate_id) payload.insurer_advocate_id = assignForm.insurer_advocate_id
      if (assignForm.investigator_id) payload.investigator_id = assignForm.investigator_id
      await caseService.assignCase(id, payload)
      await caseService.updateCaseStatus(id, 'under_investigation')
      toast.success('Case assigned successfully')
      loadAll()
    } catch (err) {
      toast.error('Assignment failed: ' + err.message)
    } finally {
      setAssigning(false)
    }
  }

  const handleUpdateStatus = async (status) => {
    try {
      await caseService.updateCaseStatus(id, status)
      toast.success('Status updated')
      loadAll()
    } catch (err) {
      toast.error('Failed to update status')
    }
  }

  const handleSetHearing = async () => {
    setSettingHearing(true)
    try {
      await supabase.from('cases').update({
        next_hearing_date: new Date(hearingDate).toISOString(),
        status: 'hearing_scheduled',
      }).eq('id', id)
      toast.success('Hearing date scheduled')
      loadAll()
      setHearingDate('')
    } catch (err) {
      toast.error('Failed to set hearing date')
    } finally {
      setSettingHearing(false)
    }
  }

  const handleRunAI = async () => {
    if (documents.length === 0) {
      toast.error('No documents uploaded yet. Upload documents first.')
      return
    }
    setRunningAI(true)
    setActiveTab('fraud')
    try {
      const response = await fetch('http://localhost:8000/api/v1/fraud/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ case_id: parseInt(id) }),
      })
      if (!response.ok) throw new Error('AI service unavailable')
      const data = await response.json()
      setFraudReport(data)
      toast.success('AI fraud analysis complete')
      loadAll()
    } catch (err) {
      const mockReport = {
        risk_score: 'medium',
        risk_explanation: 'AI backend not connected. This is a placeholder report. Connect the FastAPI backend to run real analysis.',
        contradictions: ['Backend not running — start the FastAPI server to enable AI analysis'],
        recommended_action: 'flag_for_investigator',
        created_at: new Date().toISOString(),
      }
      setFraudReport(mockReport)
      toast('AI backend not connected — showing placeholder report', { icon: '⚠' })
    } finally {
      setRunningAI(false)
    }
  }

  const handleDownload = async (doc) => {
    try {
      const url = await documentService.getDownloadUrl(doc.storage_path)
      window.open(url, '_blank')
    } catch (err) {
      toast.error('Failed to get download link')
    }
  }

  if (loading) return (
    <DashboardLayout>
      <div style={{ color: '#C9A84C', padding: '3rem', fontFamily: "'Georgia', serif" }}>Loading case…</div>
    </DashboardLayout>
  )

  if (!caseData) return (
    <DashboardLayout>
      <div style={{ color: '#E84A6B', padding: '3rem' }}>Case not found.</div>
    </DashboardLayout>
  )

  const statusCfg = STATUS_CONFIG[caseData.status] || STATUS_CONFIG.filed
  const riskCfg = RISK_CONFIG[caseData.fraud_risk] || RISK_CONFIG.pending

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ flex: 1 }}>
            <Link to="/ins/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
            <div style={styles.titleRow}>
              <h1 style={styles.title}>{caseData.mact_case_number}</h1>
              <span style={{ ...styles.badge, background: statusCfg.bg, color: statusCfg.color }}>{statusCfg.label}</span>
              <span style={{ ...styles.badge, background: riskCfg.bg, color: riskCfg.color }}>{caseData.fraud_risk} risk</span>
            </div>
            <p style={styles.sub}>Filed {formatDate(caseData.created_at)} · {caseData.accident_location}</p>
          </div>
          <div style={styles.headerActions}>
            <button onClick={handleRunAI} disabled={runningAI} style={{ ...styles.aiBtn, opacity: runningAI ? 0.7 : 1 }}>
              {runningAI ? '⏳ Analysing…' : '⚡ Run AI Fraud Analysis'}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {['details', 'documents', 'assign', 'hearing', 'fraud'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
            >
              {tab === 'details' && '◈ Case Details'}
              {tab === 'documents' && `📎 Documents (${documents.length})`}
              {tab === 'assign' && '👤 Assign'}
              {tab === 'hearing' && (caseData.next_hearing_date ? '📅 Hearing Set' : '📅 Schedule Hearing')}
              {tab === 'fraud' && '⚡ AI Report'}
            </button>
          ))}
        </div>

        {/* Tab: Details */}
        {activeTab === 'details' && (
          <div style={styles.grid2}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Case Details</h2>
              <DetailRow label="MACT Case No." value={caseData.mact_case_number} highlight />
              <DetailRow label="Accident Date" value={formatDate(caseData.accident_date)} />
              <DetailRow label="Location" value={caseData.accident_location} />
              <DetailRow label="Claimed Amount" value={formatAmount(caseData.claimed_amount)} highlight />
              <DetailRow label="Status" value={statusCfg.label} />
              <DetailRow label="Fraud Risk" value={caseData.fraud_risk} />
              {caseData.next_hearing_date && (
                <DetailRow label="Next Hearing" value={formatDate(caseData.next_hearing_date)} highlight />
              )}
              {caseData.description && (
                <div style={{ marginTop: '16px', padding: '12px', background: '#0A0A12', borderRadius: '8px' }}>
                  <div style={{ color: '#666680', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '6px' }}>Description</div>
                  <div style={{ color: '#AAAACC', fontSize: '0.88rem', lineHeight: '1.6' }}>{caseData.description}</div>
                </div>
              )}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Update Status</h2>
              <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '16px' }}>
                Current: <span style={{ color: statusCfg.color }}>{statusCfg.label}</span>
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <button
                    key={key}
                    onClick={() => handleUpdateStatus(key)}
                    disabled={caseData.status === key}
                    style={{
                      ...styles.statusBtn,
                      background: caseData.status === key ? cfg.bg : 'transparent',
                      color: caseData.status === key ? cfg.color : '#666680',
                      borderColor: caseData.status === key ? cfg.color : '#2A2A3A',
                      opacity: caseData.status === key ? 1 : 0.7,
                    }}
                  >
                    {cfg.label} {caseData.status === key && '✓'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Documents */}
        {activeTab === 'documents' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Case Documents</h2>
            {documents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#555570' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📎</div>
                No documents uploaded yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {documents.map(doc => {
                  const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                  return (
                    <div key={doc.id} style={styles.docItem}>
                      <div style={{ fontSize: '20px' }}>📄</div>
                      <div style={{ flex: 1, overflow: 'hidden' }}>
                        <div style={{ color: '#F5F0E8', fontSize: '0.85rem', marginBottom: '4px' }}>{doc.file_name}</div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span style={{ background: '#1A2030', color: '#4F8EF7', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem' }}>{typeLabel}</span>
                          <span style={{ color: '#555570', fontSize: '0.75rem' }}>{formatDate(doc.created_at)}</span>
                        </div>
                      </div>
                      <button onClick={() => handleDownload(doc)} style={styles.downloadBtn}>↓</button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Assign */}
        {activeTab === 'assign' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Assign Case</h2>
            <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
              Assign an insurer advocate and investigator to this case.
            </p>
            <div style={styles.grid2}>
              <div style={styles.field}>
                <label style={styles.label}>Insurer's Advocate</label>
                <select
                  value={assignForm.insurer_advocate_id}
                  onChange={e => setAssignForm(f => ({ ...f, insurer_advocate_id: e.target.value }))}
                  style={styles.input}
                >
                  <option value="">Select advocate…</option>
                  {advocates.map(a => (
                    <option key={a.id} value={a.id}>{a.full_name}{a.organization ? ` — ${a.organization}` : ''}</option>
                  ))}
                </select>
                {advocates.length === 0 && <span style={{ color: '#666680', fontSize: '0.78rem' }}>No insurer advocates registered yet.</span>}
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Investigator</label>
                <select
                  value={assignForm.investigator_id}
                  onChange={e => setAssignForm(f => ({ ...f, investigator_id: e.target.value }))}
                  style={styles.input}
                >
                  <option value="">Select investigator…</option>
                  {investigators.map(i => (
                    <option key={i.id} value={i.id}>{i.full_name}{i.organization ? ` — ${i.organization}` : ''}</option>
                  ))}
                </select>
                {investigators.length === 0 && <span style={{ color: '#666680', fontSize: '0.78rem' }}>No investigators registered yet.</span>}
              </div>
            </div>

            {(caseData.insurer_advocate_id || caseData.investigator_id) && (
              <div style={{ background: '#0A0A12', border: '1px solid #1A1A28', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                <div style={{ color: '#888899', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '10px' }}>Currently Assigned</div>
                {caseData.insurer_advocate_id && (
                  <div style={{ color: '#AAAACC', fontSize: '0.85rem', marginBottom: '4px' }}>
                    Advocate: <span style={{ color: '#F5F0E8' }}>{advocates.find(a => a.id === caseData.insurer_advocate_id)?.full_name || caseData.insurer_advocate_id}</span>
                  </div>
                )}
                {caseData.investigator_id && (
                  <div style={{ color: '#AAAACC', fontSize: '0.85rem' }}>
                    Investigator: <span style={{ color: '#F5F0E8' }}>{investigators.find(i => i.id === caseData.investigator_id)?.full_name || caseData.investigator_id}</span>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={handleAssign}
              disabled={assigning || (!assignForm.insurer_advocate_id && !assignForm.investigator_id)}
              style={{ ...styles.assignBtn, opacity: (assigning || (!assignForm.insurer_advocate_id && !assignForm.investigator_id)) ? 0.5 : 1 }}
            >
              {assigning ? 'Assigning…' : 'Confirm Assignment'}
            </button>
          </div>
        )}

        {/* Tab: Schedule Hearing */}
        {activeTab === 'hearing' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>📅 Schedule Hearing Date</h2>
            <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
              Set the next MACT hearing date and time. This will be visible to all 5 parties on the case and update the status to "Hearing Scheduled".
            </p>

            {caseData.next_hearing_date && (
              <div style={styles.currentHearingBox}>
                <div style={styles.currentHearingLabel}>Current Hearing Date</div>
                <div style={styles.currentHearingDate}>
                  📅 {new Date(caseData.next_hearing_date).toLocaleString('en-IN', {
                    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </div>
              </div>
            )}

            <div style={{ maxWidth: '400px' }}>
              <div style={styles.field}>
                <label style={styles.label}>New Hearing Date & Time</label>
                <input
                  type="datetime-local"
                  value={hearingDate}
                  onChange={e => setHearingDate(e.target.value)}
                  style={styles.input}
                />
              </div>

              {hearingDate && (
                <div style={styles.hearingPreview}>
                  <div style={styles.hearingPreviewLabel}>Will be set to</div>
                  <div style={styles.hearingPreviewDate}>
                    {new Date(hearingDate).toLocaleString('en-IN', {
                      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </div>
                  <div style={styles.hearingPreviewNote}>
                    Status will change to <span style={{ color: '#A070E0' }}>Hearing Scheduled</span>
                  </div>
                </div>
              )}

              <button
                onClick={handleSetHearing}
                disabled={!hearingDate || settingHearing}
                style={{ ...styles.hearingBtn, opacity: (!hearingDate || settingHearing) ? 0.5 : 1 }}
              >
                {settingHearing ? 'Scheduling…' : '📅 Set Hearing Date'}
              </button>
            </div>

            <div style={styles.hearingInfo}>
              <div style={styles.hearingInfoTitle}>Who will see this?</div>
              <div style={styles.hearingInfoList}>
                {[
                  { role: "Claimant's Advocate", where: "Case timeline on their case detail page" },
                  { role: "Respondent's Advocate", where: "Case details on their case detail page" },
                  { role: "Insurer's Advocate", where: "Case details and checklist" },
                  { role: "Investigator", where: "Case details page" },
                  { role: "Insurance Company", where: "Case details and dashboard" },
                ].map(item => (
                  <div key={item.role} style={styles.hearingInfoItem}>
                    <span style={styles.hearingInfoRole}>{item.role}</span>
                    <span style={styles.hearingInfoWhere}>{item.where}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab: AI Fraud Report */}
        {activeTab === 'fraud' && (
          <div style={styles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ ...styles.cardTitle, margin: 0 }}>AI Fraud Analysis Report</h2>
              <button onClick={handleRunAI} disabled={runningAI} style={{ ...styles.aiBtn, opacity: runningAI ? 0.7 : 1 }}>
                {runningAI ? '⏳ Running…' : '↺ Re-run Analysis'}
              </button>
            </div>

            {runningAI && (
              <div style={styles.aiLoading}>
                <div style={styles.aiLoadingDots}>Agent 1: Extracting document facts…</div>
              </div>
            )}

            {!fraudReport && !runningAI && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#555570' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>⚡</div>
                <div style={{ marginBottom: '8px' }}>No AI analysis run yet.</div>
                <div style={{ fontSize: '0.83rem' }}>Click "Run AI Fraud Analysis" to analyse all uploaded documents.</div>
              </div>
            )}

            {fraudReport && !runningAI && (
              <div>
                <div style={styles.riskScoreBox}>
                  <div style={styles.riskScoreLabel}>Overall Fraud Risk</div>
                  <div style={{
                    ...styles.riskScoreValue,
                    color: fraudReport.risk_score === 'high' ? '#E84A6B' : fraudReport.risk_score === 'medium' ? '#F0A830' : '#2ECC8A'
                  }}>
                    {(fraudReport.risk_score || 'pending').toUpperCase()}
                  </div>
                  {fraudReport.created_at && (
                    <div style={styles.riskScoreDate}>Analysed {formatDate(fraudReport.created_at)}</div>
                  )}
                </div>

                {fraudReport.risk_explanation && (
                  <div style={styles.reportSection}>
                    <div style={styles.reportSectionTitle}>Risk Explanation</div>
                    <div style={styles.reportText}>{fraudReport.risk_explanation}</div>
                  </div>
                )}

                {fraudReport.contradictions && fraudReport.contradictions.length > 0 && (
                  <div style={styles.reportSection}>
                    <div style={styles.reportSectionTitle}>Contradictions Found</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(Array.isArray(fraudReport.contradictions) ? fraudReport.contradictions : [fraudReport.contradictions]).map((c, i) => (
                        <div key={i} style={styles.contradictionItem}>
                          <span style={styles.contradictionDot}>⚠</span>
                          <span style={styles.contradictionText}>{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {fraudReport.recommended_action && (
                  <div style={styles.reportSection}>
                    <div style={styles.reportSectionTitle}>Recommended Action</div>
                    <div style={{
                      ...styles.actionBox,
                      borderColor: fraudReport.recommended_action === 'fast_track_settlement' ? '#2ECC8A' :
                        fraudReport.recommended_action === 'hold_and_query' ? '#E84A6B' : '#F0A830',
                      background: fraudReport.recommended_action === 'fast_track_settlement' ? '#102018' :
                        fraudReport.recommended_action === 'hold_and_query' ? '#2A1018' : '#2A2010',
                    }}>
                      <div style={{
                        fontWeight: '700', fontSize: '0.95rem',
                        color: fraudReport.recommended_action === 'fast_track_settlement' ? '#2ECC8A' :
                          fraudReport.recommended_action === 'hold_and_query' ? '#E84A6B' : '#F0A830',
                        textTransform: 'uppercase', letterSpacing: '0.5px',
                      }}>
                        {fraudReport.recommended_action.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

function DetailRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #13131F' }}>
      <span style={{ color: '#666680', fontSize: '0.83rem' }}>{label}</span>
      <span style={{ fontSize: '0.85rem', fontWeight: '500', color: highlight ? '#C9A84C' : '#F5F0E8', textAlign: 'right', maxWidth: '60%' }}>{value}</span>
    </div>
  )
}

const styles = {
  root: { maxWidth: '1100px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', gap: '1rem' },
  backLink: { color: '#666680', textDecoration: 'none', fontSize: '0.85rem', display: 'block', marginBottom: '8px' },
  titleRow: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' },
  title: { fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: 0, fontFamily: "'Georgia', serif" },
  badge: { padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '600', textTransform: 'capitalize' },
  sub: { color: '#666680', fontSize: '0.85rem', margin: '6px 0 0 0' },
  headerActions: { flexShrink: 0 },
  aiBtn: { background: 'linear-gradient(135deg, #1A2540, #20152A)', border: '1px solid #4F8EF7', color: '#C9A84C', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: '600', whiteSpace: 'nowrap' },
  tabs: { display: 'flex', gap: '4px', marginBottom: '1.5rem', borderBottom: '1px solid #1A1A28' },
  tab: { background: 'transparent', border: 'none', borderBottom: '2px solid transparent', color: '#666680', padding: '10px 16px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500', marginBottom: '-1px', transition: 'all 0.15s' },
  tabActive: { color: '#C9A84C', borderBottomColor: '#C9A84C' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '24px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  statusBtn: { border: '1px solid', borderRadius: '8px', padding: '10px 16px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500', textAlign: 'left', transition: 'all 0.15s' },
  docItem: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#0A0A12', borderRadius: '8px', border: '1px solid #1A1A28' },
  downloadBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px', flexShrink: 0 },
  field: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' },
  label: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '12px 14px', color: '#F5F0E8', fontSize: '0.92rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  assignBtn: { background: '#C9A84C', color: '#0D0D18', border: 'none', borderRadius: '8px', padding: '12px 32px', cursor: 'pointer', fontWeight: '700', fontSize: '0.95rem' },
  currentHearingBox: { background: '#20152A', border: '1px solid #A070E044', borderRadius: '10px', padding: '16px 20px', marginBottom: '24px' },
  currentHearingLabel: { color: '#888899', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' },
  currentHearingDate: { color: '#A070E0', fontSize: '1rem', fontWeight: '600' },
  hearingPreview: { background: '#0A0A12', border: '1px solid #1A1A28', borderRadius: '8px', padding: '14px 16px', marginBottom: '16px' },
  hearingPreviewLabel: { color: '#555570', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' },
  hearingPreviewDate: { color: '#F5F0E8', fontSize: '0.92rem', fontWeight: '600', marginBottom: '4px' },
  hearingPreviewNote: { color: '#666680', fontSize: '0.78rem' },
  hearingBtn: { background: '#A070E0', color: '#FFF', border: 'none', borderRadius: '8px', padding: '12px 28px', cursor: 'pointer', fontWeight: '700', fontSize: '0.92rem', width: '100%' },
  hearingInfo: { marginTop: '32px', padding: '20px', background: '#0A0A12', border: '1px solid #1A1A28', borderRadius: '10px' },
  hearingInfoTitle: { color: '#888899', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '12px' },
  hearingInfoList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  hearingInfoItem: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #13131F' },
  hearingInfoRole: { color: '#AAAACC', fontSize: '0.83rem' },
  hearingInfoWhere: { color: '#555570', fontSize: '0.78rem', textAlign: 'right', maxWidth: '55%' },
  aiLoading: { background: '#0A0A12', border: '1px solid #1A2540', borderRadius: '8px', padding: '24px', textAlign: 'center' },
  aiLoadingDots: { color: '#4F8EF7', fontSize: '0.88rem' },
  riskScoreBox: { background: '#0A0A12', border: '1px solid #1A1A28', borderRadius: '10px', padding: '20px', textAlign: 'center', marginBottom: '20px' },
  riskScoreLabel: { color: '#666680', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '8px' },
  riskScoreValue: { fontSize: '2.5rem', fontWeight: '700', fontFamily: "'Georgia', serif", marginBottom: '4px' },
  riskScoreDate: { color: '#555570', fontSize: '0.78rem' },
  reportSection: { marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #1A1A28' },
  reportSectionTitle: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  reportText: { color: '#AAAACC', fontSize: '0.88rem', lineHeight: '1.7' },
  contradictionItem: { display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px', background: '#1A0A0A', border: '1px solid #3A1A1A', borderRadius: '6px' },
  contradictionDot: { color: '#F0A830', flexShrink: 0 },
  contradictionText: { color: '#CCAAAA', fontSize: '0.85rem', lineHeight: '1.5' },
  actionBox: { border: '1px solid', borderRadius: '8px', padding: '16px' },
}