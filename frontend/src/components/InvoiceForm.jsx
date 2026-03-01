import { useEffect, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { PlusCircle, Trash2, AlertCircle, Building2, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatINR, amountToWords, today } from '../utils/helpers'
import { fetchCompanies } from '../api/companies'

const DEFAULT_ITEM = { serial_no: 1, description: '', quantity: '', unit: 'Nos', rate: '' }

export default function InvoiceForm({ defaultValues, onSubmit, isLoading }) {
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(null)

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: defaultValues || {
      invoice_number: '',
      date: today(),
      company_id: '',
      customer_name: '',
      customer_address: '',
      footer_notes: '',
      items: [{ ...DEFAULT_ITEM }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const watchedItems = watch('items')
  const watchedCompanyId = watch('company_id')

  // Load company list
  useEffect(() => {
    fetchCompanies().then(setCompanies).catch(() => {})
  }, [])

  // Keep selectedCompany in sync for preview badge
  useEffect(() => {
    const found = companies.find((c) => c.id === watchedCompanyId)
    setSelectedCompany(found || null)
  }, [watchedCompanyId, companies])

  // Auto-set company when editing (defaultValues may already have company_id)
  useEffect(() => {
    if (defaultValues?.company_id) {
      setValue('company_id', defaultValues.company_id)
    }
  }, [companies]) // eslint-disable-line

  // Auto-update serial numbers
  useEffect(() => {
    watchedItems.forEach((_, idx) => {
      setValue(`items.${idx}.serial_no`, idx + 1)
    })
  }, [fields.length]) // eslint-disable-line

  const subtotal = watchedItems.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0)
  }, 0)

  const internalSubmit = (data) => {
    data.items = data.items.map((item, idx) => ({
      ...item,
      serial_no: idx + 1,
      quantity: parseFloat(item.quantity),
      rate: parseFloat(item.rate),
    }))
    onSubmit(data)
  }

  const ErrMsg = ({ name }) =>
    errors[name] ? (
      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
        <AlertCircle size={12} />
        {errors[name].message}
      </p>
    ) : null

  return (
    <form onSubmit={handleSubmit(internalSubmit)} className="space-y-6">

      {/* â”€â”€ Section: Company selector â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="card">
        <div className="flex items-center justify-between mb-4 border-b pb-2">
          <h2 className="text-base font-semibold text-gray-800">Company</h2>
          <Link to="/companies/new" className="btn-secondary text-xs" target="_blank">
            <Building2 size={13} />
            Add Company
            <ExternalLink size={11} />
          </Link>
        </div>

        {companies.length === 0 ? (
          <div className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
            <AlertCircle size={16} className="shrink-0" />
            <span>No companies found. <Link to="/companies/new" className="underline font-medium">Create one first</Link>.</span>
          </div>
        ) : (
          <div>
            <label className="label">Select Company *</label>
            <select
              className={`input ${errors.company_id ? 'input-error' : ''}`}
              {...register('company_id', { required: 'Please select a company' })}
            >
              <option value="">â€” Choose a company â€”</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.reg_number ? ` (${c.reg_number})` : ''}
                </option>
              ))}
            </select>
            <ErrMsg name="company_id" />

            {selectedCompany && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-gray-600 flex gap-3">
                <Building2 size={16} className="text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-800">{selectedCompany.name}</p>
                  {selectedCompany.reg_number && <p>Reg: {selectedCompany.reg_number}</p>}
                  {selectedCompany.contact && (
                    <p className="whitespace-pre-line">{selectedCompany.contact}</p>
                  )}
                  <Link
                    to={`/companies/${selectedCompany.id}/edit`}
                    className="inline-flex items-center gap-1 mt-1 text-blue-600 hover:underline"
                    target="_blank"
                  >
                    Edit company <ExternalLink size={10} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* â”€â”€ Section: Invoice Meta â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="card">
        <h2 className="text-base font-semibold text-gray-800 mb-4 border-b pb-2">
          Invoice Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Invoice Number *</label>
            <input
              className={`input ${errors.invoice_number ? 'input-error' : ''}`}
              placeholder="INV-2026-001"
              {...register('invoice_number', { required: 'Invoice number is required' })}
            />
            <ErrMsg name="invoice_number" />
          </div>
          <div>
            <label className="label">Date *</label>
            <input
              type="date"
              className={`input ${errors.date ? 'input-error' : ''}`}
              {...register('date', { required: 'Date is required' })}
            />
            <ErrMsg name="date" />
          </div>
        </div>
      </section>

      {/* â”€â”€ Section: Customer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="card">
        <h2 className="text-base font-semibold text-gray-800 mb-4 border-b pb-2">
          Customer Details
        </h2>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="label">Customer Name *</label>
            <input
              className={`input ${errors.customer_name ? 'input-error' : ''}`}
              placeholder="John Doe"
              {...register('customer_name', { required: 'Customer name is required' })}
            />
            <ErrMsg name="customer_name" />
          </div>
          <div>
            <label className="label">Customer Address *</label>
            <textarea
              className={`input ${errors.customer_address ? 'input-error' : ''}`}
              rows={3}
              placeholder="123 Main Street, City, State - 560001"
              {...register('customer_address', { required: 'Customer address is required' })}
            />
            <ErrMsg name="customer_address" />
          </div>
        </div>
      </section>

      {/* â”€â”€ Section: Items â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="card">
        <div className="flex items-center justify-between mb-4 border-b pb-2">
          <h2 className="text-base font-semibold text-gray-800">Line Items</h2>
          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => append({ ...DEFAULT_ITEM, serial_no: fields.length + 1 })}
          >
            <PlusCircle size={14} />
            Add Item
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-600 text-white">
                <th className="px-3 py-2 text-center w-10">#</th>
                <th className="px-3 py-2 text-left">Description *</th>
                <th className="px-3 py-2 text-right w-24">Qty *</th>
                <th className="px-3 py-2 text-left w-24">Unit</th>
                <th className="px-3 py-2 text-right w-28">Rate (â‚¹) *</th>
                <th className="px-3 py-2 text-right w-28">Amount (â‚¹)</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, idx) => {
                const qty = parseFloat(watchedItems[idx]?.quantity) || 0
                const rate = parseFloat(watchedItems[idx]?.rate) || 0
                const lineTotal = qty * rate
                const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-blue-50'
                return (
                  <tr key={field.id} className={rowBg}>
                    <td className="px-3 py-2 text-center text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2">
                      <input
                        className={`input py-1 ${errors.items?.[idx]?.description ? 'input-error' : ''}`}
                        placeholder="Item description"
                        {...register(`items.${idx}.description`, { required: 'Required' })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number" min="0" step="0.01"
                        className={`input py-1 text-right ${errors.items?.[idx]?.quantity ? 'input-error' : ''}`}
                        placeholder="0"
                        {...register(`items.${idx}.quantity`, {
                          required: 'Required',
                          min: { value: 0.01, message: '>0' },
                        })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input className="input py-1" placeholder="Nos" {...register(`items.${idx}.unit`)} />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number" min="0" step="0.01"
                        className={`input py-1 text-right ${errors.items?.[idx]?.rate ? 'input-error' : ''}`}
                        placeholder="0.00"
                        {...register(`items.${idx}.rate`, {
                          required: 'Required',
                          min: { value: 0.01, message: '>0' },
                        })}
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-gray-800">
                      {formatINR(lineTotal)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {fields.length > 1 && (
                        <button type="button" className="text-red-400 hover:text-red-600" onClick={() => remove(idx)}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <div className="w-64 space-y-1">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-base font-bold bg-blue-600 text-white px-3 py-2 rounded-lg">
              <span>Grand Total</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <p className="text-xs text-green-700 italic mt-1">
              {subtotal > 0 ? amountToWords(subtotal) : ''}
            </p>
          </div>
        </div>
      </section>

      {/* â”€â”€ Section: Footer override â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="card">
        <h2 className="text-base font-semibold text-gray-800 mb-4 border-b pb-2">
          Footer Notes <span className="font-normal text-gray-400 text-xs">(optional override)</span>
        </h2>
        <div>
          <label className="label">Badge labels (comma-separated)</label>
          <input
            className="input"
            placeholder={selectedCompany?.footer_notes || 'Leave blank to use company default'}
            {...register('footer_notes')}
          />
          <p className="text-xs text-gray-400 mt-1">
            {selectedCompany?.footer_notes
              ? `Company default: "${selectedCompany.footer_notes}" â€” type here to override for this invoice only.`
              : 'Override the company default footer for this invoice only.'}
          </p>
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <button type="submit" className="btn-primary" disabled={isLoading}>
          {isLoading ? 'Savingâ€¦' : 'Save Invoice'}
        </button>
      </div>
    </form>
  )
}
