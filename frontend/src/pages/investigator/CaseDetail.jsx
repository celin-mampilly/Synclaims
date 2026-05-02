import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { documentService } from '../../services/documentService'
import { formatAmount, formatDate } from '../../utils/formatters'
import toast from 'react-hot-toast'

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

export default function INVCase() {
  const { id } = useParams()
  const { user } = useAuth()
  const [caseData, setCaseData] = useState(null)
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [activeTab, setActiveTab] = useState('details')
  const [reportForm, setReportForm] = useState({
    findings: '',
    site_visited: '',
    witness_statements: '',
    recommendation: 'genuine',
    file: null,
  })

  useEffect(() => { loadCase() }, [id])

  const loadCase = async () => {
    try {
      const [c, docs] = await Promise.all([
        caseService.getCaseById(id),
        documentService.getCaseDocuments(id),
      ])
      setCaseData(c)
      setDocuments(docs)
    } catch (err) {
      toast.error('Failed to load case')
    } finally {
      setLoading(false)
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

  const handleSubmitReport = async () => {
    if (!reportForm.findings) { toast.error('Please enter your findings'); return }
    setUploading(true)
    try {
      // Upload report file if attached
      if (reportForm.file) {
        await documentService.uploadDocument(id, reportForm.file, 'investigation_report', user.id)
      }
      // Update case status
      await caseService.updateCaseStatus(id, 'under_investigation')
      toast.success('Investigation report submitted successfully')
      setActiveTab('details')
      loadCase()
    } catch (err) {
      toast.error('Failed to submit report: ' + err.message)
    } finally {
      setUploading(false)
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
  const hasReport = documents.some(d => d.document_type === 'investigation_report')

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <Link to="/inv/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
          <div style={styles.titleRow}>
            <h1 style={styles.title}>{caseData.mact_case_number}</h1>
            <span style={{ ...styles.badge, background: statusCfg.bg, color: statusCfg.color }}>{statusCfg.label}</span>
            <span style={{ ...styles.badge, background: riskCfg.bg, color: riskCfg.color }}>{caseData.fraud_risk} risk</span>
            {hasReport && (
              <span style={{ ...styles.badge, background: '#102018', color: '#2ECC8A' }}>✓ Report Submitted</span>
            )}
          </div>
          <p style={styles.sub}>Assigned for investigation · {caseData.accident_location}</p>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {['details', 'documents', 'report'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
            >
              {tab === 'details' && '◈ Case Details'}
              {tab === 'documents' && `📎 Documents (${documents.length})`}
              {tab === 'report' && (hasReport ? '✓ Report Submitted' : '📝 Submit Report')}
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
              <DetailRow label="Accident Location" value={caseData.accident_location} />
              <DetailRow label="Claimed Amount" value={formatAmount(caseData.claimed_amount)} highlight />
              <DetailRow label="Status" value={statusCfg.label} />
              <DetailRow label="Fraud Risk" value={caseData.fraud_risk} />
              {caseData.description && (
                <div style={styles.descBox}>
                  <div style={styles.descLabel}>Description</div>
                  <div style={styles.descText}>{caseData.description}</div>
                </div>
              )}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Investigation Checklist</h2>
              <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '20px' }}>
                Items to verify during your investigation.
              </p>
              {[
                { label: 'Visit accident site', desc: 'Document road conditions, skid marks, signage' },
                { label: 'Verify FIR details', desc: 'Confirm FIR number, date, and time match' },
                { label: 'Hospital verification', desc: 'Confirm admission date, injury records, bills' },
                { label: 'Witness statements', desc: 'Collect 2-3 witness accounts if available' },
                { label: 'Vehicle inspection', desc: 'Verify vehicle numbers and damage extent' },
                { label: 'Insurance policy check', desc: 'Confirm policy was valid on accident date' },
              ].map((item, i) => (
                <div key={i} style={styles.checkItem}>
                  <div style={styles.checkBox}>
                    <div style={styles.checkNum}>{i + 1}</div>
                  </div>
                  <div>
                    <div style={styles.checkLabel}>{item.label}</div>
                    <div style={styles.checkDesc}>{item.desc}</div>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setActiveTab('report')}
                style={styles.startReportBtn}
              >
                {hasReport ? '✓ Report Already Submitted' : '📝 Submit Investigation Report →'}
              </button>
            </div>
          </div>
        )}

        {/* Tab: Documents */}
        {activeTab === 'documents' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Case Documents</h2>
            <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '20px' }}>
              Review all documents uploaded by the claimant's advocate before starting your investigation.
            </p>
            {documents.length === 0 ? (
              <div style={styles.emptyDocs}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📎</div>
                <div>No documents uploaded yet.</div>
              </div>
            ) : (
              <div style={styles.docGrid}>
                {documents.map(doc => {
                  const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                  const isReport = doc.document_type === 'investigation_report'
                  return (
                    <div key={doc.id} style={{ ...styles.docCard, borderColor: isReport ? '#2ECC8A33' : '#1A1A28' }}>
                      <div style={styles.docCardIcon}>
                        {isReport ? '📋' : doc.document_type === 'injury_photos' ? '🖼' : '📄'}
                      </div>
                      <div style={styles.docCardInfo}>
                        <div style={styles.docCardName}>{doc.file_name}</div>
                        <div style={styles.docCardMeta}>
                          <span style={{
                            ...styles.docTypeBadge,
                            background: isReport ? '#102018' : '#1A2030',
                            color: isReport ? '#2ECC8A' : '#4F8EF7',
                          }}>{typeLabel}</span>
                          <span style={styles.docDate}>{formatDate(doc.created_at)}</span>
                        </div>
                      </div>
                      <button onClick={() => handleDownload(doc)} style={styles.downloadBtn}>
                        ↓ View
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Submit Report */}
        {activeTab === 'report' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>
              {hasReport ? '✓ Investigation Report Submitted' : 'Submit Investigation Report'}
            </h2>

            {hasReport ? (
              <div style={styles.reportSubmitted}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
                <div style={{ color: '#2ECC8A', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
                  Report already submitted
                </div>
                <div style={{ color: '#666680', fontSize: '0.88rem' }}>
                  Your investigation report has been uploaded and is visible to the insurance company.
                </div>
                <button
                  onClick={() => setActiveTab('documents')}
                  style={{ ...styles.startReportBtn, marginTop: '20px', width: 'auto', padding: '10px 24px' }}
                >
                  View Documents →
                </button>
              </div>
            ) : (
              <>
                <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
                  Fill in your findings and optionally upload a PDF report. This will be visible to the insurance company.
                </p>

                <div style={styles.formGrid}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Site Visited / Location Details</label>
                      <input
                        type="text"
                        value={reportForm.site_visited}
                        onChange={e => setReportForm(f => ({ ...f, site_visited: e.target.value }))}
                        placeholder="e.g. NH-44 near Krishnagiri, visited on 05 May 2026"
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Investigation Findings *</label>
                      <textarea
                        value={reportForm.findings}
                        onChange={e => setReportForm(f => ({ ...f, findings: e.target.value }))}
                        placeholder="Describe your findings in detail — accident site conditions, vehicle damage observed, injury verification, FIR cross-check results..."
                        style={{ ...styles.input, minHeight: '140px', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Witness Statements</label>
                      <textarea
                        value={reportForm.witness_statements}
                        onChange={e => setReportForm(f => ({ ...f, witness_statements: e.target.value }))}
                        placeholder="Summarise any witness statements collected..."
                        style={{ ...styles.input, minHeight: '80px', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Recommendation</label>
                      <select
                        value={reportForm.recommendation}
                        onChange={e => setReportForm(f => ({ ...f, recommendation: e.target.value }))}
                        style={styles.input}
                      >
                        <option value="genuine">Genuine Claim — recommend settlement</option>
                        <option value="suspicious">Suspicious — flag for further review</option>
                        <option value="fraudulent">Fraudulent — recommend rejection</option>
                        <option value="partial">Partial claim — amount to be reduced</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Upload Report PDF (Optional)</label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={e => setReportForm(f => ({ ...f, file: e.target.files[0] }))}
                        style={styles.fileInput}
                      />
                      {reportForm.file && (
                        <span style={styles.fileName}>✓ {reportForm.file.name}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recommendation preview */}
                {reportForm.recommendation && (
                  <div style={{
                    ...styles.recBox,
                    borderColor: reportForm.recommendation === 'genuine' ? '#2ECC8A' :
                      reportForm.recommendation === 'fraudulent' ? '#E84A6B' : '#F0A830',
                    background: reportForm.recommendation === 'genuine' ? '#102018' :
                      reportForm.recommendation === 'fraudulent' ? '#2A1018' : '#2A2010',
                  }}>
                    <span style={{
                      fontWeight: '700',
                      color: reportForm.recommendation === 'genuine' ? '#2ECC8A' :
                        reportForm.recommendation === 'fraudulent' ? '#E84A6B' : '#F0A830',
                    }}>
                      {reportForm.recommendation === 'genuine' && '✓ Recommendation: Genuine Claim'}
                      {reportForm.recommendation === 'suspicious' && '⚠ Recommendation: Suspicious — Flag for Review'}
                      {reportForm.recommendation === 'fraudulent' && '✕ Recommendation: Fraudulent Claim'}
                      {reportForm.recommendation === 'partial' && '◑ Recommendation: Partial Settlement'}
                    </span>
                  </div>
                )}

                <button
                  onClick={handleSubmitReport}
                  disabled={uploading}
                  style={{ ...styles.submitBtn, opacity: uploading ? 0.7 : 1 }}
                >
                  {uploading ? 'Submitting…' : '✓ Submit Investigation Report'}
                </button>
              </>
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
  header: { marginBottom: '1.5rem' },
  backLink: { color: '#666680', textDecoration: 'none', fontSize: '0.85rem', display: 'block', marginBottom: '8px' },
  titleRow: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '4px' },
  title: { fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: 0, fontFamily: "'Georgia', serif" },
  badge: { padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '600', textTransform: 'capitalize' },
  sub: { color: '#666680', fontSize: '0.85rem', margin: 0 },
  tabs: { display: 'flex', gap: '4px', marginBottom: '1.5rem', borderBottom: '1px solid #1A1A28' },
  tab: { background: 'transparent', border: 'none', borderBottom: '2px solid transparent', color: '#666680', padding: '10px 16px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500', marginBottom: '-1px', transition: 'all 0.15s' },
  tabActive: { color: '#E84A6B', borderBottomColor: '#E84A6B' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '24px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  descBox: { marginTop: '16px', padding: '12px', background: '#0A0A12', borderRadius: '8px' },
  descLabel: { color: '#666680', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' },
  descText: { color: '#AAAACC', fontSize: '0.88rem', lineHeight: '1.6' },
  checkItem: { display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '14px' },
  checkBox: { flexShrink: 0 },
  checkNum: { width: '24px', height: '24px', borderRadius: '50%', background: '#1A1A28', border: '1px solid #2A2A3A', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666680', fontSize: '0.75rem', fontWeight: '700' },
  checkLabel: { color: '#F5F0E8', fontSize: '0.85rem', fontWeight: '500', marginBottom: '2px' },
  checkDesc: { color: '#666680', fontSize: '0.78rem' },
  startReportBtn: { background: '#E84A6B', color: '#FFF', border: 'none', borderRadius: '8px', padding: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '0.88rem', width: '100%', marginTop: '16px' },
  emptyDocs: { textAlign: 'center', padding: '3rem', color: '#555570' },
  docGrid: { display: 'flex', flexDirection: 'column', gap: '10px' },
  docCard: { display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: '#0A0A12', borderRadius: '10px', border: '1px solid' },
  docCardIcon: { fontSize: '24px', flexShrink: 0 },
  docCardInfo: { flex: 1, overflow: 'hidden' },
  docCardName: { color: '#F5F0E8', fontSize: '0.88rem', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  docCardMeta: { display: 'flex', gap: '8px', alignItems: 'center' },
  docTypeBadge: { background: '#1A2030', color: '#4F8EF7', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem' },
  docDate: { color: '#555570', fontSize: '0.75rem' },
  downloadBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', padding: '6px 12px', cursor: 'pointer', fontSize: '0.78rem', flexShrink: 0 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '20px' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '4px' },
  label: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '12px 14px', color: '#F5F0E8', fontSize: '0.92rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", outline: 'none', width: '100%', boxSizing: 'border-box' },
  fileInput: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '10px 14px', color: '#888899', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box', cursor: 'pointer' },
  fileName: { color: '#2ECC8A', fontSize: '0.75rem', marginTop: '4px', display: 'block' },
  recBox: { border: '1px solid', borderRadius: '8px', padding: '14px', marginBottom: '20px' },
  submitBtn: { background: '#E84A6B', color: '#FFF', border: 'none', borderRadius: '8px', padding: '14px 32px', cursor: 'pointer', fontWeight: '700', fontSize: '0.95rem', width: '100%' },
  reportSubmitted: { textAlign: 'center', padding: '2rem' },
}