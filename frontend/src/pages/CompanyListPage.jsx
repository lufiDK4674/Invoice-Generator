import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Plus, Building2, Pencil, Trash2, FileText } from 'lucide-react'
import { fetchCompanies, deleteCompany } from '../api/companies'
import { formatDate } from '../utils/helpers'
import Spinner from '../components/Spinner'

export default function CompanyListPage() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)

  const load = () =>
    fetchCompanies()
      .then(setCompanies)
      .catch(() => toast.error('Failed to load companies'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete company "${name}"?`)) return
    setDeletingId(id)
    try {
      await deleteCompany(id)
      toast.success('Company deleted')
      setCompanies((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete company')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your organisation profiles</p>
        </div>
        <Link to="/companies/new" className="btn-primary">
          <Plus size={16} />
          Add Company
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : companies.length === 0 ? (
        <div className="card text-center py-16">
          <Building2 size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 mb-4">No companies yet. Add one to start issuing invoices.</p>
          <Link to="/companies/new" className="btn-primary inline-flex">
            <Plus size={16} /> Add Company
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((c) => (
            <div key={c.id} className="card flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Building2 size={22} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{c.name}</p>
                  {c.reg_number && (
                    <p className="text-xs text-gray-500">Reg: {c.reg_number}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">
                    Added {formatDate(c.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-gray-50">
                <Link
                  to={`/invoices?company_id=${c.id}`}
                  className="btn-secondary text-xs flex-1 justify-center"
                  title="View invoices"
                >
                  <FileText size={13} />
                  Invoices
                </Link>
                <Link
                  to={`/companies/${c.id}/edit`}
                  className="btn-secondary text-xs px-3"
                  title="Edit"
                >
                  <Pencil size={13} />
                </Link>
                <button
                  onClick={() => handleDelete(c.id, c.name)}
                  disabled={deletingId === c.id}
                  className="btn-danger text-xs px-3"
                  title="Delete"
                >
                  {deletingId === c.id ? <Spinner size="sm" /> : <Trash2 size={13} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
