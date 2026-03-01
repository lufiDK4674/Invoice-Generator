import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { ChevronLeft, AlertCircle } from 'lucide-react'
import { createCompany, updateCompany, fetchCompany } from '../api/companies'
import Spinner from '../components/Spinner'

function ErrMsg({ error }) {
  if (!error) return null
  return (
    <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
      <AlertCircle size={12} />
      {error.message}
    </p>
  )
}

export default function CompanyFormPage() {
  const { id } = useParams()    // present when editing
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      logo_url: '',
      reg_number: '',
      contact: '',
      footer_notes: '',
    },
  })

  useEffect(() => {
    if (!isEdit) return
    fetchCompany(id)
      .then((data) => reset(data))
      .catch(() => toast.error('Company not found'))
      .finally(() => setLoading(false))
  }, [id]) // eslint-disable-line

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      if (isEdit) {
        await updateCompany(id, data)
        toast.success('Company updated!')
      } else {
        await createCompany(data)
        toast.success('Company created!')
      }
      navigate('/companies')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save company')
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

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <button
          onClick={() => navigate('/companies')}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"
        >
          <ChevronLeft size={16} />
          Back to Companies
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? 'Edit Company' : 'Add Company'}
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Company details are reused across all invoices — fill them once.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
        <div>
          <label className="label">Company / Organisation Name *</label>
          <input
            className={`input ${errors.name ? 'input-error' : ''}`}
            placeholder="Acme Organic Farms"
            {...register('name', { required: 'Name is required' })}
          />
          <ErrMsg error={errors.name} />
        </div>

        <div>
          <label className="label">Registration Number (GST / CIN)</label>
          <input
            className="input"
            placeholder="GSTIN / Reg / CIN"
            {...register('reg_number')}
          />
        </div>

        <div>
          <label className="label">Logo URL (optional)</label>
          <input
            className="input"
            placeholder="https://example.com/logo.png"
            {...register('logo_url')}
          />
          <p className="text-xs text-gray-400 mt-1">
            Publicly accessible image URL — shown on PDF header.
          </p>
        </div>

        <div>
          <label className="label">Contact Details</label>
          <textarea
            className="input"
            rows={4}
            placeholder={`123 Main Street, City\nPhone: +91 98765 43210\nEmail: info@company.com`}
            {...register('contact')}
          />
          <p className="text-xs text-gray-400 mt-1">
            Each line prints separately on the invoice header.
          </p>
        </div>

        <div>
          <label className="label">Default Footer Badges</label>
          <input
            className="input"
            placeholder="Organic, Chemical Free, Farm Fresh"
            {...register('footer_notes')}
          />
          <p className="text-xs text-gray-400 mt-1">
            Comma-separated. Applied to all invoices from this company (overridable per invoice).
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <button type="button" className="btn-secondary" onClick={() => navigate('/companies')}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <><Spinner size="sm" /> Saving…</> : isEdit ? 'Save Changes' : 'Create Company'}
          </button>
        </div>
      </form>
    </div>
  )
}
