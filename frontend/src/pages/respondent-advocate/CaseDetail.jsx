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

export default function RACase() {
  const { id } = useParams()
  const { user } = useAuth()
  const [caseData, setCaseData] = useState(null)
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState('details')
  const [statementForm, setStatementForm] = useState({
    admission: 'deny',
    response: '',
    vehicle_details: '',
    licence_valid: 'yes',
    insurance_valid: 'yes',
    file: null,
  })
  const [uploadForm, setUploadForm] = useState({ file: null, doc_type: 'rc_book' })
  const [uploading, setUploading] = useState(false)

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

  const handleUploadDoc = async () => {
    if (!uploadForm.file) { toast.error('Please select a file'); return }
    setUploading(true)
    try {
      await documentService.uploadDocument(id, uploadForm.file, uploadForm.doc_type, user.id)
      toast.success('Document uploaded')
      setUploadForm({ file: null, doc_type: 'rc_book' })
      loadCase()
    } catch (err) {
      toast.error('Upload failed: ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSubmitStatement = async () => {
    if (!statementForm.response) { toast.error('Please enter your response'); return }
    setSubmitting(true)
    try {
      if (statementForm.file) {
        await documentService.uploadDocument(id, statementForm.file, 'return_statement', user.id)
      }
      toast.success('Return statement filed successfully')
      setActiveTab('details')
      loadCase()
    } catch (err) {
      toast.error('Failed to file statement: ' + err.message)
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

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <Link to="/ra/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
          <div style={styles.titleRow}>
            <h1 style={styles.title}>{caseData.mact_case_number}</h1>
            <span style={{ ...styles.badge, background: statusCfg.bg, color: statusCfg.color }}>{statusCfg.label}</span>
            <span style={{ ...styles.badge, background: riskCfg.bg, color: riskCfg.color }}>{caseData.fraud_risk} risk</span>
            {hasReturnStatement && (
              <span style={{ ...styles.badge, background: '#102018', color: '#2ECC8A' }}>✓ Return Statement Filed</span>
            )}
          </div>
          <p style={styles.sub}>Respondent's advocate · {caseData.accident_location}</p>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {['details', 'documents', 'upload', 'statement'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
            >
              {tab === 'details' && '◈ Case Details'}
              {tab === 'documents' && `📎 Documents (${documents.length})`}
              {tab === 'upload' && '↑ Upload Docs'}
              {tab === 'statement' && (hasReturnStatement ? '✓ Statement Filed' : '📝 File Statement')}
            </button>
          ))}
        </div>

        {/* Tab: Details */}
        {activeTab === 'details' && (
          <div style={styles.grid2}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Claim Details</h2>
              <DetailRow label="MACT Case No." value={caseData.mact_case_number} highlight />
              <DetailRow label="Accident Date" value={formatDate(caseData.accident_date)} />
              <DetailRow label="Accident Location" value={caseData.accident_location} />
              <DetailRow label="Claimed Amount" value={formatAmount(caseData.claimed_amount)} highlight />
              <DetailRow label="Status" value={statusCfg.label} />
              {caseData.next_hearing_date && (
                <DetailRow label="Next Hearing" value={formatDate(caseData.next_hearing_date)} highlight />
              )}
              {caseData.description && (
                <div style={styles.descBox}>
                  <div style={styles.descLabel}>Claimant's Description</div>
                  <div style={styles.descText}>{caseData.description}</div>
                </div>
              )}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Respondent Checklist</h2>
              <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '20px' }}>
                Steps to complete on behalf of the respondent.
              </p>
              {[
                { label: 'Review claim petition', desc: 'Go through the compensation petition filed', done: true },
                { label: 'Upload RC Book & Licence', desc: 'Upload vehicle RC book and driving licence', done: documents.some(d => ['rc_book', 'driving_licence'].includes(d.document_type)) },
                { label: 'Upload Insurance Policy', desc: 'Upload valid insurance policy document', done: documents.some(d => d.document_type === 'insurance_policy') },
                { label: 'File return statement', desc: 'File the respondent\'s return statement', done: hasReturnStatement },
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
              <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                <button onClick={() => setActiveTab('upload')} style={{ ...styles.actionBtn, background: '#7C5CBF', flex: 1 }}>
                  ↑ Upload Documents
                </button>
                {!hasReturnStatement && (
                  <button onClick={() => setActiveTab('statement')} style={{ ...styles.actionBtn, flex: 1 }}>
                    📝 File Statement
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Documents */}
        {activeTab === 'documents' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Case Documents</h2>
            {documents.length === 0 ? (
              <div style={styles.emptyDocs}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📎</div>
                <div>No documents uploaded yet.</div>
                <button onClick={() => setActiveTab('upload')} style={{ ...styles.actionBtn, marginTop: '16px', width: 'auto', padding: '10px 24px' }}>
                  ↑ Upload Documents →
                </button>
              </div>
            ) : (
              <div style={styles.docList}>
                {documents.map(doc => {
                  const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                  return (
                    <div key={doc.id} style={styles.docItem}>
                      <div style={{ fontSize: '20px' }}>📄</div>
                      <div style={{ flex: 1, overflow: 'hidden' }}>
                        <div style={{ color: '#F5F0E8', fontSize: '0.85rem', marginBottom: '4px' }}>{doc.file_name}</div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span style={{ background: '#1A2030', color: '#7C5CBF', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem' }}>{typeLabel}</span>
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

        {/* Tab: Upload Documents */}
        {activeTab === 'upload' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Upload Documents</h2>
            <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
              Upload RC book, driving licence, insurance policy and other respondent documents.
            </p>
            <div style={styles.grid2}>
              <div style={styles.field}>
                <label style={styles.label}>Document Type</label>
                <select
                  value={uploadForm.doc_type}
                  onChange={e => setUploadForm(f => ({ ...f, doc_type: e.target.value }))}
                  style={styles.input}
                >
                  {DOCUMENT_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>File (PDF, JPG, PNG)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => setUploadForm(f => ({ ...f, file: e.target.files[0] }))}
                  style={styles.fileInput}
                />
                {uploadForm.file && <span style={styles.fileName}>✓ {uploadForm.file.name}</span>}
              </div>
            </div>
            <button
              onClick={handleUploadDoc}
              disabled={uploading}
              style={{ ...styles.uploadBtn, opacity: uploading ? 0.7 : 1 }}
            >
              {uploading ? 'Uploading…' : '↑ Upload Document'}
            </button>

            {/* Show uploaded docs */}
            {documents.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <div style={{ color: '#888899', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '12px' }}>
                  Uploaded ({documents.length})
                </div>
                <div style={styles.docList}>
                  {documents.map(doc => {
                    const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                    return (
                      <div key={doc.id} style={styles.docItem}>
                        <div style={{ fontSize: '16px' }}>📄</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ color: '#F5F0E8', fontSize: '0.83rem' }}>{doc.file_name}</div>
                          <div style={{ color: '#7C5CBF', fontSize: '0.75rem' }}>{typeLabel}</div>
                        </div>
                        <button onClick={() => handleDownload(doc)} style={styles.downloadBtn}>↓</button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: File Return Statement */}
        {activeTab === 'statement' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>
              {hasReturnStatement ? '✓ Return Statement Filed' : 'File Return Statement'}
            </h2>

            {hasReturnStatement ? (
              <div style={styles.submitted}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
                <div style={{ color: '#2ECC8A', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
                  Return statement already filed
                </div>
                <div style={{ color: '#666680', fontSize: '0.88rem' }}>
                  Your return statement has been filed and is visible to all parties.
                </div>
              </div>
            ) : (
              <>
                <p style={{ color: '#666680', fontSize: '0.85rem', marginBottom: '24px' }}>
                  File the respondent's return statement on behalf of your client. This is served digitally to the claimant's advocate.
                </p>

                <div style={styles.formGrid}>
                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Respondent's Admission</label>
                      <select
                        value={statementForm.admission}
                        onChange={e => setStatementForm(f => ({ ...f, admission: e.target.value }))}
                        style={styles.input}
                      >
                        <option value="deny">Deny — contest the claim</option>
                        <option value="admit">Admit — accept liability</option>
                        <option value="partial">Partial admission</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Driving Licence Valid at Accident</label>
                      <select
                        value={statementForm.licence_valid}
                        onChange={e => setStatementForm(f => ({ ...f, licence_valid: e.target.value }))}
                        style={styles.input}
                      >
                        <option value="yes">Yes — valid licence</option>
                        <option value="no">No — licence expired/invalid</option>
                        <option value="unknown">Unknown / Under verification</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Vehicle Details</label>
                      <input
                        type="text"
                        value={statementForm.vehicle_details}
                        onChange={e => setStatementForm(f => ({ ...f, vehicle_details: e.target.value }))}
                        placeholder="e.g. TN-01-AB-1234, Hero Splendor"
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={styles.field}>
                      <label style={styles.label}>Insurance Valid at Accident</label>
                      <select
                        value={statementForm.insurance_valid}
                        onChange={e => setStatementForm(f => ({ ...f, insurance_valid: e.target.value }))}
                        style={styles.input}
                      >
                        <option value="yes">Yes — valid policy</option>
                        <option value="no">No — policy lapsed</option>
                        <option value="unknown">Unknown / Under verification</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Response / Statement *</label>
                      <textarea
                        value={statementForm.response}
                        onChange={e => setStatementForm(f => ({ ...f, response: e.target.value }))}
                        placeholder="State the respondent's position in detail — version of events, contest of liability, challenge to claimed amount, any mitigating factors..."
                        style={{ ...styles.input, minHeight: '120px', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={styles.field}>
                      <label style={styles.label}>Upload Return Statement PDF (Optional)</label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={e => setStatementForm(f => ({ ...f, file: e.target.files[0] }))}
                        style={styles.fileInput}
                      />
                      {statementForm.file && <span style={styles.fileName}>✓ {statementForm.file.name}</span>}
                    </div>
                  </div>
                </div>

                {/* Admission preview */}
                <div style={{
                  ...styles.admissionBox,
                  borderColor: statementForm.admission === 'admit' ? '#2ECC8A' :
                    statementForm.admission === 'deny' ? '#E84A6B' : '#F0A830',
                  background: statementForm.admission === 'admit' ? '#102018' :
                    statementForm.admission === 'deny' ? '#2A1018' : '#2A2010',
                }}>
                  <span style={{
                    fontWeight: '700',
                    color: statementForm.admission === 'admit' ? '#2ECC8A' :
                      statementForm.admission === 'deny' ? '#E84A6B' : '#F0A830',
                  }}>
                    {statementForm.admission === 'deny' && '✕ Position: Deny — Contest the Claim'}
                    {statementForm.admission === 'admit' && '✓ Position: Admit Liability'}
                    {statementForm.admission === 'partial' && '◑ Position: Partial Admission'}
                  </span>
                </div>

                <button
                  onClick={handleSubmitStatement}
                  disabled={submitting}
                  style={{ ...styles.submitBtn, opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? 'Filing…' : '📝 File Return Statement'}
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
  tabActive: { color: '#7C5CBF', borderBottomColor: '#7C5CBF' },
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
  actionBtn: { background: '#7C5CBF', color: '#FFF', border: 'none', borderRadius: '8px', padding: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '0.88rem' },
  emptyDocs: { textAlign: 'center', padding: '3rem', color: '#555570' },
  docList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  docItem: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#0A0A12', borderRadius: '8px', border: '1px solid #1A1A28' },
  downloadBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', padding: '6px 12px', cursor: 'pointer', fontSize: '0.78rem', flexShrink: 0 },
  field: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '4px' },
  label: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '12px 14px', color: '#F5F0E8', fontSize: '0.92rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", outline: 'none', width: '100%', boxSizing: 'border-box' },
  fileInput: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '10px 14px', color: '#888899', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box', cursor: 'pointer' },
  fileName: { color: '#2ECC8A', fontSize: '0.75rem', marginTop: '4px', display: 'block' },
  uploadBtn: { background: '#7C5CBF', color: '#FFF', border: 'none', borderRadius: '8px', padding: '12px 24px', cursor: 'pointer', fontWeight: '700', fontSize: '0.88rem' },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '20px' },
  admissionBox: { border: '1px solid', borderRadius: '8px', padding: '14px', marginBottom: '20px' },
  submitBtn: { background: '#7C5CBF', color: '#FFF', border: 'none', borderRadius: '8px', padding: '14px 32px', cursor: 'pointer', fontWeight: '700', fontSize: '0.95rem', width: '100%' },
  submitted: { textAlign: 'center', padding: '2rem' },
}