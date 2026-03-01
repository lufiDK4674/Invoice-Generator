import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ChevronLeft } from 'lucide-react'
import { createInvoice } from '../api/invoices'
import InvoiceForm from '../components/InvoiceForm'

export default function CreateInvoicePage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (data) => {
    setIsLoading(true)
    try {
      const invoice = await createInvoice(data)
      toast.success('Invoice created!')
      navigate(`/invoices/${invoice.id}`)
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to create invoice'
      toast.error(msg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={() => navigate('/invoices')}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"
        >
          <ChevronLeft size={16} />
          Back to Invoices
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Create Invoice</h1>
        <p className="text-sm text-gray-500 mt-0.5">Fill in the details to generate a new invoice</p>
      </div>

      <InvoiceForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  )
}
