import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Plus, FileText, Eye, Download, Pencil, Trash2, Search, Building2, X } from 'lucide-react'
import { fetchInvoices, deleteInvoice, downloadPdf } from '../api/invoices'
import { formatINR, formatDate } from '../utils/helpers'
import Spinner from '../components/Spinner'

export default function InvoiceListPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const companyIdFilter = searchParams.get('company_id')

  const load = async () => {
    try {
      const params = companyIdFilter ? { company_id: companyIdFilter } : {}
      const data = await fetchInvoices(params)
      setInvoices(data)
    } catch {
      toast.error('Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [companyIdFilter]) // eslint-disable-line

  const handleDelete = async (id, invoiceNumber) => {
    if (!window.confirm(`Delete invoice ${invoiceNumber}? This cannot be undone.`)) return
    setDeletingId(id)
    try {
      await deleteInvoice(id)
      toast.success('Invoice deleted')
      setInvoices((prev) => prev.filter((inv) => inv.id !== id))
    } catch {
      toast.error('Failed to delete invoice')
    } finally {
      setDeletingId(null)
    }
  }

  const handleDownload = async (id, invoiceNumber) => {
    setDownloadingId(id)
    try {
      await downloadPdf(id, invoiceNumber)
      toast.success('PDF downloaded')
    } catch {
      toast.error('Failed to generate PDF')
    } finally {
      setDownloadingId(null)
    }
  }

  const filtered = invoices.filter((inv) =>
    [inv.invoice_number, inv.customer_name, inv.company?.name]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const companyName = invoices[0]?.company?.name

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage and download your invoices</p>
        </div>
        <Link to="/invoices/new" className="btn-primary">
          <Plus size={16} />
          New Invoice
        </Link>
      </div>

      {/* Company filter badge */}
      {companyIdFilter && (
        <div className="flex items-center gap-2 mb-4 p-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
          <Building2 size={15} className="shrink-0" />
          <span>Filtered by company: <strong>{companyName || companyIdFilter}</strong></span>
          <button
            onClick={() => setSearchParams({})}
            className="ml-auto text-blue-500 hover:text-blue-700"
            title="Clear filter"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Search by invoice number, customer or org…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          <FileText size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">
            {search ? 'No invoices match your search.' : 'No invoices yet. Create your first one!'}
          </p>
          {!search && (
            <Link to="/invoices/new" className="btn-primary mt-4 inline-flex">
              <Plus size={16} /> Create Invoice
            </Link>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Invoice #</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Company</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Customer</th>
                  <th className="px-4 py-3 text-right font-semibold text-gray-600">Total</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-blue-600">
                      <Link to={`/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoice_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(inv.date)}</td>
                    <td className="px-4 py-3 text-gray-800">
                      <Link
                        to={`/invoices?company_id=${inv.company?.id}`}
                        className="hover:text-blue-600 hover:underline"
                      >
                        {inv.company?.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-800">{inv.customer_name}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      {formatINR(inv.total)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          to={`/invoices/${inv.id}`}
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="View"
                        >
                          <Eye size={15} />
                        </Link>
                        <Link
                          to={`/invoices/${inv.id}/edit`}
                          className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </Link>
                        <button
                          onClick={() => handleDownload(inv.id, inv.invoice_number)}
                          disabled={downloadingId === inv.id}
                          className="p-1.5 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-50"
                          title="Download PDF"
                        >
                          {downloadingId === inv.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <Download size={15} />
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(inv.id, inv.invoice_number)}
                          disabled={deletingId === inv.id}
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === inv.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 border-t border-gray-100 text-xs text-gray-400 text-right">
            {filtered.length} invoice{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  )
}
