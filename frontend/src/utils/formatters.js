export const formatAmount = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

export const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

export const formatCaseId = (id) => `SC/${new Date().getFullYear()}/${String(id).padStart(5, '0')}`

export const RISK_COLORS = {
  low: 'bg-green-100 text-green-800',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-red-100 text-red-800',
}

export const STATUS_COLORS = {
  filed: 'bg-blue-100 text-blue-800',
  under_investigation: 'bg-yellow-100 text-yellow-800',
  hearing_scheduled: 'bg-purple-100 text-purple-800',
  settled: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}