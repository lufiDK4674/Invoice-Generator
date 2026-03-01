import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ChevronLeft } from 'lucide-react'
import { fetchInvoice, updateInvoice } from '../api/invoices'
import InvoiceForm from '../components/InvoiceForm'
import Spinner from '../components/Spinner'

export default function EditInvoicePage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchInvoice(id)
      .then((data) => {
        // format items for form default values
        const formData = {
          ...data,
          date: data.date, // YYYY-MM-DD string from API
          items: (data.items || [])
            .sort((a, b) => a.serial_no - b.serial_no)
            .map((item) => ({
              serial_no: item.serial_no,
              description: item.description,
              quantity: String(parseFloat(item.quantity)),
              unit: item.unit,
              rate: String(parseFloat(item.rate)),
            })),
        }
        setInvoice(formData)
      })
      .catch(() => toast.error('Invoice not found'))
      .finally(() => setLoading(false))
  }, [id])

  const handleSubmit = async (data) => {
    setSaving(true)
    try {
      await updateInvoice(id, data)
      toast.success('Invoice updated!')
      navigate(`/invoices/${id}`)
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to update invoice'
      toast.error(msg)
    } finally {
      setSaving(false)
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
    return <p className="text-center text-gray-500 py-16">Invoice not found.</p>
  }

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={() => navigate(`/invoices/${id}`)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"
        >
          <ChevronLeft size={16} />
          Back to Invoice
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Edit Invoice</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Editing: <span className="font-medium">{invoice.invoice_number}</span>
        </p>
      </div>

      <InvoiceForm defaultValues={invoice} onSubmit={handleSubmit} isLoading={saving} />
    </div>
  )
}
