import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import DashboardLayout from '../../components/common/DashboardLayout'
import { useAuth } from '../../context/AuthContext'
import { caseService } from '../../services/caseService'
import { documentService } from '../../services/documentService'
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
  { value: 'other', label: 'Other' },
]

const STEPS = ['Case Details', 'Upload Documents', 'Review & Submit']

export default function FileClaim() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [createdCase, setCreatedCase] = useState(null)

  const [form, setForm] = useState({
    accident_date: '',
    accident_location: '',
    claimed_amount: '',
    description: '',
  })

  const [documents, setDocuments] = useState([
    { file: null, doc_type: 'fir' }
  ])

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const addDocument = () => {
    setDocuments(d => [...d, { file: null, doc_type: 'other' }])
  }

  const removeDocument = (i) => {
    setDocuments(d => d.filter((_, idx) => idx !== i))
  }

  const updateDoc = (i, key, value) => {
    setDocuments(d => d.map((doc, idx) => idx === i ? { ...doc, [key]: value } : doc))
  }

  const handleNext = async () => {
    if (step === 0) {
      if (!form.accident_date || !form.accident_location || !form.claimed_amount) {
        toast.error('Please fill all required fields')
        return
      }
      setLoading(true)
      try {
        const payload = {
          accident_date: new Date(form.accident_date).toISOString(),
          accident_location: form.accident_location,
          claimed_amount: parseFloat(form.claimed_amount),
          description: form.description,
          claimant_advocate_id: user.id,
        }
        const newCase = await caseService.createCase(payload)
        setCreatedCase(newCase)
        setStep(1)
      } catch (err) {
        toast.error('Failed to create case: ' + err.message)
      } finally {
        setLoading(false)
      }
    } else if (step === 1) {
      setStep(2)
    }
  }

  const handleSubmit = async () => {
    setLoading(true)
    const filledDocs = documents.filter(d => d.file)
    try {
      for (const doc of filledDocs) {
        await documentService.uploadDocument(createdCase.id, doc.file, doc.doc_type, user.id)
      }
      toast.success(`Case ${createdCase.mact_case_number} filed successfully!`)
      navigate(`/ca/case/${createdCase.id}`)
    } catch (err) {
      toast.error('Failed to upload documents: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout>
      <div style={styles.root}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <Link to="/ca/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
            <h1 style={styles.title}>File New Claim</h1>
            <p style={styles.sub}>Motor Accident Claims Tribunal — Compensation Petition</p>
          </div>
        </div>

        {/* Stepper */}
        <div style={styles.stepper}>
          {STEPS.map((s, i) => (
            <div key={s} style={styles.stepItem}>
              <div style={{
                ...styles.stepCircle,
                background: i < step ? '#2ECC8A' : i === step ? '#C9A84C' : '#1A1A28',
                borderColor: i <= step ? (i < step ? '#2ECC8A' : '#C9A84C') : '#2A2A3A',
                color: i <= step ? '#0D0D18' : '#555570',
              }}>
                {i < step ? '✓' : i + 1}
              </div>
              <span style={{
                ...styles.stepLabel,
                color: i === step ? '#F5F0E8' : i < step ? '#2ECC8A' : '#555570',
              }}>{s}</span>
              {i < STEPS.length - 1 && (
                <div style={{
                  ...styles.stepLine,
                  background: i < step ? '#2ECC8A' : '#1A1A28',
                }} />
              )}
            </div>
          ))}
        </div>

        {/* Step 0: Case Details */}
        {step === 0 && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Accident & Claim Details</h2>
            <div style={styles.grid2}>
              <Field
                label="Date of Accident *"
                type="datetime-local"
                value={form.accident_date}
                onChange={set('accident_date')}
              />
              <Field
                label="Claimed Compensation Amount (₹) *"
                type="number"
                value={form.claimed_amount}
                onChange={set('claimed_amount')}
                placeholder="e.g. 500000"
              />
            </div>
            <Field
              label="Accident Location *"
              type="text"
              value={form.accident_location}
              onChange={set('accident_location')}
              placeholder="e.g. NH-44, near Krishnagiri Toll Plaza, Tamil Nadu"
            />
            <div style={styles.field}>
              <label style={styles.label}>Description of Accident</label>
              <textarea
                value={form.description}
                onChange={set('description')}
                placeholder="Briefly describe how the accident occurred, injuries sustained, vehicle details..."
                style={{ ...styles.input, minHeight: '100px', resize: 'vertical' }}
              />
            </div>
          </div>
        )}

        {/* Step 1: Documents */}
        {step === 1 && (
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Upload Supporting Documents</h2>
              <span style={styles.caseTag}>{createdCase?.mact_case_number}</span>
            </div>
            <p style={styles.cardSub}>Upload FIR, medical bills, hospital records, and other evidence. You can also upload later from the case page.</p>

            <div style={styles.docList}>
              {documents.map((doc, i) => (
                <div key={i} style={styles.docRow}>
                  <div style={styles.docType}>
                    <label style={styles.label}>Document Type</label>
                    <select
                      value={doc.doc_type}
                      onChange={e => updateDoc(i, 'doc_type', e.target.value)}
                      style={styles.input}
                    >
                      {DOCUMENT_TYPES.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div style={styles.docFile}>
                    <label style={styles.label}>File</label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={e => updateDoc(i, 'file', e.target.files[0])}
                      style={styles.fileInput}
                    />
                    {doc.file && <span style={styles.fileName}>✓ {doc.file.name}</span>}
                  </div>
                  {documents.length > 1 && (
                    <button onClick={() => removeDocument(i)} style={styles.removeBtn}>✕</button>
                  )}
                </div>
              ))}
            </div>

            <button onClick={addDocument} style={styles.addDocBtn}>
              + Add Another Document
            </button>
          </div>
        )}

        {/* Step 2: Review */}
        {step === 2 && (
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Review & Submit</h2>
              <span style={styles.caseTag}>{createdCase?.mact_case_number}</span>
            </div>

            <div style={styles.reviewSection}>
              <h3 style={styles.reviewHeading}>Case Details</h3>
              <div style={styles.reviewGrid}>
                <ReviewRow label="MACT Case No." value={createdCase?.mact_case_number} />
                <ReviewRow label="Accident Date" value={new Date(form.accident_date).toLocaleString('en-IN')} />
                <ReviewRow label="Location" value={form.accident_location} />
                <ReviewRow label="Claimed Amount" value={`₹${parseFloat(form.claimed_amount).toLocaleString('en-IN')}`} />
                <ReviewRow label="Filed By" value={profile?.full_name} />
                {form.description && <ReviewRow label="Description" value={form.description} />}
              </div>
            </div>

            <div style={styles.reviewSection}>
              <h3 style={styles.reviewHeading}>Documents to Upload</h3>
              {documents.filter(d => d.file).length === 0 ? (
                <p style={{ color: '#666680', fontSize: '0.88rem' }}>No documents selected. You can upload them later from the case page.</p>
              ) : (
                documents.filter(d => d.file).map((doc, i) => (
                  <div key={i} style={styles.reviewDoc}>
                    <span style={styles.reviewDocType}>{DOCUMENT_TYPES.find(t => t.value === doc.doc_type)?.label}</span>
                    <span style={styles.reviewDocName}>{doc.file.name}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={styles.actions}>
          {step > 0 && (
            <button
              onClick={() => setStep(s => s - 1)}
              style={styles.backBtn}
              disabled={loading}
            >
              ← Back
            </button>
          )}
          {step < 2 ? (
            <button
              onClick={handleNext}
              disabled={loading}
              style={{ ...styles.nextBtn, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Creating case…' : step === 1 ? 'Review →' : 'Next →'}
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{ ...styles.nextBtn, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Filing claim…' : '✓ File Claim'}
            </button>
          )}
        </div>
      </div>
    </DashboardLayout>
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
      />
    </div>
  )
}

function ReviewRow({ label, value }) {
  return (
    <div style={styles.reviewRow}>
      <span style={styles.reviewLabel}>{label}</span>
      <span style={styles.reviewValue}>{value}</span>
    </div>
  )
}

const styles = {
  root: { maxWidth: '800px' },
  header: { marginBottom: '2rem' },
  backLink: { color: '#666680', textDecoration: 'none', fontSize: '0.85rem', display: 'block', marginBottom: '8px' },
  title: { fontSize: '1.9rem', fontWeight: '400', color: '#F5F0E8', margin: '0 0 4px 0', fontFamily: "'Georgia', serif" },
  sub: { color: '#666680', fontSize: '0.88rem', margin: 0 },
  stepper: { display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '0' },
  stepItem: { display: 'flex', alignItems: 'center', flex: 1 },
  stepCircle: { width: '32px', height: '32px', borderRadius: '50%', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', fontWeight: '700', flexShrink: 0, transition: 'all 0.2s' },
  stepLabel: { fontSize: '0.8rem', marginLeft: '8px', whiteSpace: 'nowrap', transition: 'color 0.2s' },
  stepLine: { flex: 1, height: '2px', margin: '0 12px', transition: 'background 0.2s' },
  card: { background: '#0D0D18', border: '1px solid #1A1A28', borderRadius: '12px', padding: '28px', marginBottom: '1.5rem' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  cardTitle: { color: '#F5F0E8', fontSize: '1.1rem', fontWeight: '600', margin: '0 0 20px 0', fontFamily: "'Georgia', serif" },
  cardSub: { color: '#666680', fontSize: '0.85rem', margin: '0 0 20px 0' },
  caseTag: { background: '#1A2030', color: '#C9A84C', padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontFamily: "'Georgia', serif" },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '1.25rem' },
  label: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '500', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  input: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '12px 14px', color: '#F5F0E8', fontSize: '0.92rem', fontFamily: "'Helvetica Neue', Arial, sans-serif", outline: 'none', width: '100%', boxSizing: 'border-box' },
  docList: { display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' },
  docRow: { display: 'grid', gridTemplateColumns: '1fr 1.5fr auto', gap: '12px', alignItems: 'end', background: '#0A0A12', padding: '16px', borderRadius: '8px', border: '1px solid #1A1A28' },
  docType: {},
  docFile: {},
  fileInput: { background: '#13131F', border: '1px solid #2A2A3A', borderRadius: '8px', padding: '10px 14px', color: '#888899', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box', cursor: 'pointer' },
  fileName: { color: '#2ECC8A', fontSize: '0.78rem', marginTop: '4px', display: 'block' },
  removeBtn: { background: '#2A1018', border: '1px solid #3A1020', color: '#E84A6B', borderRadius: '6px', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px' },
  addDocBtn: { background: 'transparent', border: '1px dashed #2A2A3A', borderRadius: '8px', color: '#666680', padding: '10px 20px', cursor: 'pointer', fontSize: '0.85rem', width: '100%', transition: 'all 0.15s' },
  reviewSection: { marginBottom: '1.5rem' },
  reviewHeading: { color: '#9999BB', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 12px 0', fontFamily: "'Helvetica Neue', Arial, sans-serif" },
  reviewGrid: { display: 'flex', flexDirection: 'column', gap: '8px' },
  reviewRow: { display: 'flex', gap: '1rem', padding: '10px 0', borderBottom: '1px solid #13131F' },
  reviewLabel: { color: '#666680', fontSize: '0.85rem', width: '160px', flexShrink: 0 },
  reviewValue: { color: '#F5F0E8', fontSize: '0.85rem' },
  reviewDoc: { display: 'flex', gap: '12px', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #13131F' },
  reviewDocType: { background: '#1A2030', color: '#4F8EF7', padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem' },
  reviewDocName: { color: '#888899', fontSize: '0.85rem' },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: '12px' },
  backBtn: { background: 'transparent', border: '1px solid #2A2A3A', borderRadius: '8px', color: '#888899', padding: '12px 24px', cursor: 'pointer', fontSize: '0.9rem' },
  nextBtn: { background: '#C9A84C', color: '#0D0D18', border: 'none', borderRadius: '8px', padding: '12px 32px', cursor: 'pointer', fontSize: '0.95rem', fontWeight: '700' },
}