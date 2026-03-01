import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// ─── Invoices ─────────────────────────────────────────────────────────────────

export const fetchInvoices = (params = {}) =>
  api.get('/invoices', { params }).then((r) => r.data)

export const fetchInvoice = (id) =>
  api.get(`/invoices/${id}`).then((r) => r.data)

export const createInvoice = (data) =>
  api.post('/invoices/', data).then((r) => r.data)

export const updateInvoice = (id, data) =>
  api.put(`/invoices/${id}`, data).then((r) => r.data)

export const deleteInvoice = (id) =>
  api.delete(`/invoices/${id}`)

export const downloadPdf = async (id, invoiceNumber) => {
  const response = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' })
  const url = window.URL.createObjectURL(
    new Blob([response.data], { type: 'application/pdf' })
  )
  const a = document.createElement('a')
  a.href = url
  a.download = `invoice_${invoiceNumber}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export const getPdfUrl = (id) => `/api/invoices/${id}/pdf`
