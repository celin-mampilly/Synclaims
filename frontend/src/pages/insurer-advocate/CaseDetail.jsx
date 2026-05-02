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

export default function IACase() {
  const { id } = useParams()
  const { user } = useAuth()
  const [caseData, setCaseData] = useState(null)
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState('details')
  const [objectionForm, setObjectionForm] = useState({
    grounds: '',
    legal_provisions: '',
    amount_disputed: '',
    recommendation: 'contest',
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

  const handleSubmitObjection = async () => {
    if (!objectionForm.grounds) { toast.error('Please enter grounds for objection'); return }
    setSubmitting(true)
    try {
      if (objectionForm.file) {
        await documentService.uploadDocument(id, objectionForm.file, 'return_statement', user.id)
      }
      toast.success('Return statement / objection filed successfully')
      setActiveTab('details')
      loadCase()
    } catch (err) {
      toast.error('Failed to file objection: ' + err.message)
    } finally {
      setSubmitting(false)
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
  const hasReturnStatement = documents.some(d => d.document_type === 'return_statement')
  const investigationReport = documents.find(d => d.document_type === 'investigation_report')

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <Link to="/ia/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
          <div style={styles.titleRow}>
            <h1 style={styles.title}>{caseData.mact_case_number}</h1>
            <span style={{ ...styles.badge, background: statusCfg.bg, color: statusCfg.color }}>{statusCfg.label}</span>
            <span style={{ ...styles.badge, background: riskCfg.bg, color: riskCfg.color }}>{caseData.fraud_risk} risk</span>
            {hasReturnStatement && (
              <span style={{ ...styles.badge, background: '#102018', color: '#2ECC8A' }}>✓ Objection Filed</span>
            )}
          </div>
          <p style={styles.sub}>Assigned as insurer advocate · {caseData.accident_location}</p>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {['details', 'documents', 'objection'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
            >
              {tab === 'details' && '◈ Case Details'}
              {tab === 'documents' && `📎 Documents (${documents.length})`}
              {tab === 'objection' && (hasReturnStatement ? '✓ Objection Filed' : '⚖ File Objection')}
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
              {caseData.next_hearing_date && (
                <DetailRow label="Next Hearing" value={formatDate(caseData.next_hearing_date)} highlight />
              )}
              {caseData.description && (
                <div style={styles.descBox}>
                  <div style={styles.descLabel}>Description</div>
                  <div style={styles.descText}>{caseData.description}</div>
                </div>
              )}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Advocate Action Checklist</h2>
              <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '20px' }}>
                Steps to complete as the insurer's advocate.
              </p>
              {[
                { label: 'Review claim petition', desc: 'Check all details in the filed petition', done: true },
                { label: 'Review documents', desc: 'Verify FIR, medical records, bills', done: documents.length > 0 },
                { label: 'Check investigation report', desc: 'Review investigator\'s findings', done: !!investigationReport },
                { label: 'File return statement', desc: 'File objection / return statement before MACT', done: hasReturnStatement },
                { label: 'Attend hearing', desc: 'Appear before MACT on hearing date', done: caseData.status === 'settled' },
              ].map((item, i) => (
                <div key={i} style={styles.checkItem}>
                  <div style={{
                    ...styles.checkDot,
                    background: item.done ? '#2ECC8A' : '#1A1A28',
                    borderColor: item.done ? '#2ECC8A' : '#2A2A3A',
                    color: item.done ? '#0D0D18' : '#555570',
                  }}>
                    {item.done ? '✓' : i + 1}
                  </div>
                  <div>
                    <div style={{ ...styles.checkLabel, color: item.done ? '#2ECC8A' : '#F5F0E8' }}>{item.label}</div>
                    <div style={styles.checkDesc}>{item.desc}</div>
                  </div>
                </div>
              ))}

              {!hasReturnStatement && (
                <button onClick={() => setActiveTab('objection')} style={styles.actionBtn}>
                  ⚖ File Return Statement / Objection →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab: Documents */}
        {activeTab === 'documents' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Case Documents</h2>
            <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '20px' }}>
              All documents uploaded across all parties for this case.
            </p>
            {documents.length === 0 ? (
              <div style={styles.emptyDocs}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📎</div>
                <div>No documents uploaded yet.</div>
              </div>
            ) : (
              <div style={styles.docList}>
                {documents.map(doc => {
                  const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                  const isImportant = ['investigation_report', 'return_statement', 'fir'].includes(doc.document_type)
                  return (
                    <div key={doc.id} style={{ ...styles.docItem, borderColor: isImportant ? '#C9A84C33' : '#1A1A28' }}>
                      <div style={{ fontSize: '20px' }}>
                        {doc.document_type === 'investigation_report' ? '🔍' :
                          doc.document_type === 'return_statement' ? '⚖' :
                            doc.document_type === 'injury_photos' ? '🖼' : '📄'}
                      </div>
                      <div style={{ flex: 1, overflow: 'hidden' }}>
                        <div style={{ color: '#F5F0E8', fontSize: '0.85rem', marginBottom: '4px' }}>{doc.file_name}</div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span style={{
                            background: isImportant ? '#1A1510' : '#1A2030',
                            color: isImportant ? '#C9A84C' : '#4F8EF7',
                            padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem'
                          }}>{typeLabel}</span>
                          <span style={{ color: '#555570', fontSize: '0.75rem' }}>{formatDate(doc.created_at)}</span>
                        </div>
                      </div>
                      <button onClick={() => handleDownload(doc)} style={styles.downloadBtn}>↓ View</button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: File Objection */}
        {activeTab === 'objection' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>
              {hasReturnStatement ? '✓ Return Statement Already Filed' : 'File Return Statement / Objection'}
            </h2>

            {hasReturnStatement ? (
              <div style={styles.submitted}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
                <div style={{ color: '#2ECC8A', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
                  Return statement already filed
                </div>
                <div style={{ color: '#666680', fontSize: '0.88rem', marginBottom: '20px' }}>
                  Your return statement has been filed and served to the claimant's advocate.
                </div>
                <button onClick={() => setActiveTab('documents')} style={{ ...styles.actionBtn, width: 'auto', padding: '10px 24px' }}>
                  View Documents →
                </button>
              </div>
            ) : (
              <>
                <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
                  File your return statement contesting the claim before MACT. This will be served to the claimant's advocate digitally.
                </p>

                <div style={styles.formGrid}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Grounds for Objection / Contest *</label>
                      <textarea
                        value={objectionForm.grounds}
                        onChange={e => setObjectionForm(f => ({ ...f, grounds: e.target.value }))}
                        placeholder="State the grounds on which the insurance company contests this claim — e.g. policy conditions, contributory negligence, inflated claim amount, fraudulent documentation..."
                        style={{ ...styles.input, minHeight: '120px', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Legal Provisions Cited</label>
                      <input
                        type="text"
                        value={objectionForm.legal_provisions}
                        onChange={e => setObjectionForm(f => ({ ...f, legal_provisions: e.target.value }))}
                        placeholder="e.g. Section 149 MV Act, Policy Clause 4(b)"
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Disputed Amount (₹)</label>
                      <input
                        type="number"
                        value={objectionForm.amount_disputed}
                        onChange={e => setObjectionForm(f => ({ ...f, amount_disputed: e.target.value }))}
                        placeholder="Amount the insurer disputes"
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Insurer's Position</label>
                      <select
                        value={objectionForm.recommendation}
                        onChange={e => setObjectionForm(f => ({ ...f, recommendation: e.target.value }))}
                        style={styles.input}
                      >
                        <option value="contest">Contest — deny full claim</option>
                        <option value="partial">Partial settlement — reduce amount</option>
                        <option value="accept">Accept — no contest</option>
                        <option value="negotiate">Negotiate — open to settlement</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Upload Return Statement PDF (Optional)</label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={e => setObjectionForm(f => ({ ...f, file: e.target.files[0] }))}
                        style={styles.fileInput}
                      />
                      {objectionForm.file && (
                        <span style={styles.fileName}>✓ {objectionForm.file.name}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Position preview */}
                {objectionForm.recommendation && (
                  <div style={{
                    ...styles.positionBox,
                    borderColor: objectionForm.recommendation === 'accept' ? '#2ECC8A' :
                      objectionForm.recommendation === 'contest' ? '#E84A6B' :
                        objectionForm.recommendation === 'negotiate' ? '#C9A84C' : '#F0A830',
                    background: objectionForm.recommendation === 'accept' ? '#102018' :
                      objectionForm.recommendation === 'contest' ? '#2A1018' :
                        objectionForm.recommendation === 'negotiate' ? '#1A1510' : '#2A2010',
                  }}>
                    <span style={{
                      fontWeight: '700',
                      color: objectionForm.recommendation === 'accept' ? '#2ECC8A' :
                        objectionForm.recommendation === 'contest' ? '#E84A6B' :
                          objectionForm.recommendation === 'negotiate' ? '#C9A84C' : '#F0A830',
                    }}>
                      {objectionForm.recommendation === 'contest' && '✕ Position: Contest — Deny Full Claim'}
                      {objectionForm.recommendation === 'partial' && '◑ Position: Partial Settlement'}
                      {objectionForm.recommendation === 'accept' && '✓ Position: Accept Claim'}
                      {objectionForm.recommendation === 'negotiate' && '⟷ Position: Open to Negotiation'}
                    </span>
                    {objectionForm.amount_disputed && (
                      <div style={{ color: '#888899', fontSize: '0.83rem', marginTop: '4px' }}>
                        Disputed amount: ₹{parseFloat(objectionForm.amount_disputed).toLocaleString('en-IN')}
                        {' '}of {formatAmount(caseData.claimed_amount)} claimed
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={handleSubmitObjection}
                  disabled={submitting}
                  style={{ ...styles.submitBtn, opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? 'Filing…' : '⚖ File Return Statement'}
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
  tabActive: { color: '#E8834A', borderBottomColor: '#E8834A' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '24px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  descBox: { marginTop: '16px', padding: '12px', background: '#0A0A12', borderRadius: '8px' },
  descLabel: { color: '#666680', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' },
  descText: { color: '#AAAACC', fontSize: '0.88rem', lineHeight: '1.6' },
  checkItem: { display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '14px' },
  checkDot: { width: '24px', height: '24px', borderRadius: '50%', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700', flexShrink: 0, transition: 'all 0.2s' },
  checkLabel: { fontSize: '0.85rem', fontWeight: '500', marginBottom: '2px' },
  checkDesc: { color: '#666680', fontSize: '0.78rem' },
  actionBtn: { background: '#E8834A', color: '#FFF', border: 'none', borderRadius: '8px', padding: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '0.88rem', width: '100%', marginTop: '16px' },
  emptyDocs: { textAlign: 'center', padding: '3rem', color: '#555570' },
  docList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  docItem: { display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: '#0A0A12', borderRadius: '10px', border: '1px solid' },
  downloadBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', padding: '6px 12px', cursor: 'pointer', fontSize: '0.78rem', flexShrink: 0 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '20px' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '4px' },
  label: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '12px 14px', color: '#F5F0E8', fontSize: '0.92rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", outline: 'none', width: '100%', boxSizing: 'border-box' },
  fileInput: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '10px 14px', color: '#888899', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box', cursor: 'pointer' },
  fileName: { color: '#2ECC8A', fontSize: '0.75rem', marginTop: '4px', display: 'block' },
  positionBox: { border: '1px solid', borderRadius: '8px', padding: '14px', marginBottom: '20px' },
  submitBtn: { background: '#E8834A', color: '#FFF', border: 'none', borderRadius: '8px', padding: '14px 32px', cursor: 'pointer', fontWeight: '700', fontSize: '0.95rem', width: '100%' },
  submitted: { textAlign: 'center', padding: '2rem' },
}