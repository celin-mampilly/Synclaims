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

export default function CACase() {
  const { id } = useParams()
  const { user } = useAuth()
  const [caseData, setCaseData] = useState(null)
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [newDoc, setNewDoc] = useState({ file: null, doc_type: 'fir' })
  const [showUpload, setShowUpload] = useState(false)

  useEffect(() => {
    loadCase()
  }, [id])

  const loadCase = async () => {
    try {
      const [c, docs] = await Promise.all([
        caseService.getCaseById(id),
        documentService.getCaseDocuments(id)
      ])
      setCaseData(c)
      setDocuments(docs)
    } catch (err) {
      toast.error('Failed to load case')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async () => {
    if (!newDoc.file) { toast.error('Please select a file'); return }
    setUploading(true)
    try {
      await documentService.uploadDocument(id, newDoc.file, newDoc.doc_type, user.id)
      toast.success('Document uploaded')
      setNewDoc({ file: null, doc_type: 'fir' })
      setShowUpload(false)
      loadCase()
    } catch (err) {
      toast.error('Upload failed: ' + err.message)
    } finally {
      setUploading(false)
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
          <div>
            <Link to="/ca/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
            <div style={styles.titleRow}>
              <h1 style={styles.title}>{caseData.mact_case_number}</h1>
              <span style={{ ...styles.statusBadge, background: statusCfg.bg, color: statusCfg.color }}>
                {statusCfg.label}
              </span>
              <span style={{ ...styles.statusBadge, background: riskCfg.bg, color: riskCfg.color }}>
                {caseData.fraud_risk} risk
              </span>
            </div>
            <p style={styles.sub}>Filed on {formatDate(caseData.created_at)}</p>
          </div>
        </div>

        <div style={styles.layout}>
          {/* Left: Case Info */}
          <div style={styles.leftCol}>
            {/* Case Details Card */}
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Case Details</h2>
              <div style={styles.detailGrid}>
                <DetailRow label="MACT Case No." value={caseData.mact_case_number} highlight />
                <DetailRow label="Accident Date" value={formatDate(caseData.accident_date)} />
                <DetailRow label="Accident Location" value={caseData.accident_location} />
                <DetailRow label="Claimed Amount" value={formatAmount(caseData.claimed_amount)} highlight />
                <DetailRow label="Status" value={statusCfg.label} />
                <DetailRow label="Fraud Risk" value={caseData.fraud_risk} />
                {caseData.next_hearing_date && (
                  <DetailRow label="Next Hearing" value={formatDate(caseData.next_hearing_date)} highlight />
                )}
              </div>
              {caseData.description && (
                <div style={styles.description}>
                  <div style={styles.descLabel}>Description</div>
                  <div style={styles.descText}>{caseData.description}</div>
                </div>
              )}
            </div>

            {/* Timeline */}
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Case Timeline</h2>
              <div style={styles.timeline}>
                <TimelineItem
                  date={formatDate(caseData.created_at)}
                  title="Claim Filed"
                  desc="Compensation petition filed before MACT"
                  done
                />
                <TimelineItem
                  date={caseData.respondent_advocate_id ? '—' : 'Pending'}
                  title="Return Statement"
                  desc="Respondent's advocate to file return statement"
                  done={!!caseData.respondent_advocate_id}
                />
                <TimelineItem
                  date={caseData.investigator_id ? '—' : 'Pending'}
                  title="Investigation"
                  desc="Investigator assigned and report submitted"
                  done={!!caseData.investigator_id}
                />
                <TimelineItem
                  date={caseData.next_hearing_date ? formatDate(caseData.next_hearing_date) : 'Pending'}
                  title="Hearing Scheduled"
                  desc="MACT hearing date set"
                  done={caseData.status === 'hearing_scheduled' || caseData.status === 'settled'}
                />
                <TimelineItem
                  date={caseData.status === 'settled' ? '—' : 'Pending'}
                  title="Settlement"
                  desc="Case settled and compensation awarded"
                  done={caseData.status === 'settled'}
                  last
                />
              </div>
            </div>
          </div>

          {/* Right: Documents */}
          <div style={styles.rightCol}>
            <div style={styles.card}>
              <div style={styles.cardHeaderRow}>
                <h2 style={styles.cardTitle}>Documents</h2>
                <button
                  onClick={() => setShowUpload(o => !o)}
                  style={styles.uploadToggleBtn}
                >
                  {showUpload ? '✕ Cancel' : '+ Upload'}
                </button>
              </div>

              {/* Upload form */}
              {showUpload && (
                <div style={styles.uploadBox}>
                  <div style={styles.field}>
                    <label style={styles.label}>Document Type</label>
                    <select
                      value={newDoc.doc_type}
                      onChange={e => setNewDoc(d => ({ ...d, doc_type: e.target.value }))}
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
                      onChange={e => setNewDoc(d => ({ ...d, file: e.target.files[0] }))}
                      style={styles.fileInput}
                    />
                    {newDoc.file && <span style={styles.fileName}>✓ {newDoc.file.name}</span>}
                  </div>
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    style={{ ...styles.uploadBtn, opacity: uploading ? 0.7 : 1 }}
                  >
                    {uploading ? 'Uploading…' : 'Upload Document'}
                  </button>
                </div>
              )}

              {/* Document list */}
              {documents.length === 0 ? (
                <div style={styles.emptyDocs}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📎</div>
                  <div>No documents uploaded yet.</div>
                </div>
              ) : (
                <div style={styles.docList}>
                  {documents.map(doc => {
                    const typeLabel = DOCUMENT_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type
                    return (
                      <div key={doc.id} style={styles.docItem}>
                        <div style={styles.docIcon}>📄</div>
                        <div style={styles.docInfo}>
                          <div style={styles.docName}>{doc.file_name}</div>
                          <div style={styles.docMeta}>
                            <span style={styles.docTypeBadge}>{typeLabel}</span>
                            <span style={styles.docDate}>{formatDate(doc.created_at)}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDownload(doc)}
                          style={styles.downloadBtn}
                          title="Download"
                        >
                          ↓
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

function DetailRow({ label, value, highlight }) {
  return (
    <div style={styles.detailRow}>
      <span style={styles.detailLabel}>{label}</span>
      <span style={{ ...styles.detailValue, color: highlight ? '#C9A84C' : '#F5F0E8' }}>{value}</span>
    </div>
  )
}

function TimelineItem({ date, title, desc, done, last }) {
  return (
    <div style={styles.timelineItem}>
      <div style={styles.timelineLeft}>
        <div style={{
          ...styles.timelineDot,
          background: done ? '#2ECC8A' : '#1A1A28',
          borderColor: done ? '#2ECC8A' : '#2A2A3A',
        }}>
          {done && <span style={{ fontSize: '10px' }}>✓</span>}
        </div>
        {!last && <div style={{ ...styles.timelineLine, background: done ? '#2ECC8A33' : '#1A1A28' }} />}
      </div>
      <div style={styles.timelineContent}>
        <div style={styles.timelineTitle}>{title}</div>
        <div style={styles.timelineDesc}>{desc}</div>
        <div style={styles.timelineDate}>{date}</div>
      </div>
    </div>
  )
}

const styles = {
  root: { maxWidth: '1100px' },
  header: { marginBottom: '2rem' },
  backLink: { color: '#666680', textDecoration: 'none', fontSize: '0.85rem', display: 'block', marginBottom: '8px' },
  titleRow: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' },
  title: { fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: '0', fontFamily: "'Georgia', serif" },
  statusBadge: { padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '600', textTransform: 'capitalize' },
  sub: { color: '#666680', fontSize: '0.85rem', margin: '6px 0 0 0' },
  layout: { display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', alignItems: 'start' },
  leftCol: { display: 'flex', flexDirection: 'column', gap: '1.5rem' },
  rightCol: { display: 'flex', flexDirection: 'column', gap: '1.5rem' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '24px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  cardHeaderRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  detailGrid: { display: 'flex', flexDirection: 'column', gap: '0' },
  detailRow: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #13131F' },
  detailLabel: { color: '#666680', fontSize: '0.83rem' },
  detailValue: { fontSize: '0.85rem', fontWeight: '500', textAlign: 'right', maxWidth: '60%' },
  description: { marginTop: '16px', padding: '12px', background: '#0A0A12', borderRadius: '8px' },
  descLabel: { color: '#666680', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' },
  descText: { color: '#AAAACC', fontSize: '0.88rem', lineHeight: '1.6' },
  timeline: { display: 'flex', flexDirection: 'column' },
  timelineItem: { display: 'flex', gap: '12px' },
  timelineLeft: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '28px', flexShrink: 0 },
  timelineDot: { width: '28px', height: '28px', borderRadius: '50%', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D0D18', fontWeight: '700', flexShrink: 0 },
  timelineLine: { width: '2px', flex: 1, minHeight: '20px', margin: '4px 0' },
  timelineContent: { paddingBottom: '20px', flex: 1 },
  timelineTitle: { color: '#F5F0E8', fontSize: '0.88rem', fontWeight: '600', marginBottom: '2px' },
  timelineDesc: { color: '#666680', fontSize: '0.8rem', marginBottom: '2px' },
  timelineDate: { color: '#555570', fontSize: '0.75rem' },
  uploadToggleBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', padding: '6px 14px', cursor: 'pointer', fontSize: '0.82rem' },
  uploadBox: { background: '#0A0A12', border: '1px solid #1A1A28', borderRadius: '8px', padding: '16px', marginBottom: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' },
  label: { color: '#9999BB', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.6px', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', padding: '10px 12px', color: '#F5F0E8', fontSize: '0.88rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  fileInput: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', padding: '8px 12px', color: '#888899', fontSize: '0.83rem', width: '100%', boxSizing: 'border-box', cursor: 'pointer' },
  fileName: { color: '#2ECC8A', fontSize: '0.75rem', marginTop: '4px', display: 'block' },
  uploadBtn: { background: '#C9A84C', color: '#0D0D18', border: 'none', borderRadius: '6px', padding: '10px 20px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', width: '100%' },
  emptyDocs: { textAlign: 'center', padding: '2rem', color: '#555570', fontSize: '0.85rem' },
  docList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  docItem: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#0A0A12', borderRadius: '8px', border: '1px solid #1A1A28' },
  docIcon: { fontSize: '20px', flexShrink: 0 },
  docInfo: { flex: 1, overflow: 'hidden' },
  docName: { color: '#F5F0E8', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' },
  docMeta: { display: 'flex', gap: '8px', alignItems: 'center' },
  docTypeBadge: { background: '#1A2030', color: '#4F8EF7', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem' },
  docDate: { color: '#555570', fontSize: '0.75rem' },
  downloadBtn: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '6px', color: '#C9A84C', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px', flexShrink: 0 },
}