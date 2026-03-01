import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useReactToPrint } from 'react-to-print'
import toast from 'react-hot-toast'
import { ChevronLeft, Download, Printer, Pencil, Trash2 } from 'lucide-react'
import { fetchInvoice, downloadPdf, deleteInvoice } from '../api/invoices'
import InvoicePreview from '../components/InvoicePreview'
import Spinner from '../components/Spinner'

export default function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const printRef = useRef()

  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchInvoice(id)
      .then(setInvoice)
      .catch(() => toast.error('Invoice not found'))
      .finally(() => setLoading(false))
  }, [id])

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Invoice_${invoice?.invoice_number}`,
  })

  const handleDownload = async () => {
    setPdfLoading(true)
    try {
      await downloadPdf(id, invoice.invoice_number)
      toast.success('PDF downloaded')
    } catch {
      toast.error('Failed to generate PDF')
    } finally {
      setPdfLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete invoice ${invoice.invoice_number}? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await deleteInvoice(id)
      toast.success('Invoice deleted')
      navigate('/invoices')
    } catch {
      toast.error('Failed to delete invoice')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="card text-center py-16">
        <p className="text-gray-500">Invoice not found.</p>
        <Link to="/invoices" className="btn-primary mt-4 inline-flex">
          Back to Invoices
        </Link>
      </div>
    )
  }

  return (
    <div>
      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 no-print">
        <div>
          <button
            onClick={() => navigate('/invoices')}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2"
          >
            <ChevronLeft size={16} />
            Back to Invoices
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            Invoice #{invoice.invoice_number}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/invoices/${id}/edit`} className="btn-secondary">
            <Pencil size={15} />
            Edit
          </Link>
          <button onClick={handlePrint} className="btn-secondary">
            <Printer size={15} />
            Print
          </button>
          <button onClick={handleDownload} disabled={pdfLoading} className="btn-primary">
            {pdfLoading ? <Spinner size="sm" /> : <Download size={15} />}
            Download PDF
          </button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? <Spinner size="sm" /> : <Trash2 size={15} />}
            Delete
          </button>
        </div>
      </div>

      {/* ── Preview ── */}
      <InvoicePreview ref={printRef} invoice={invoice} />
    </div>
  )
}
