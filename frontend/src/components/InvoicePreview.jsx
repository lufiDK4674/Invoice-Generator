import { forwardRef } from 'react'
import { formatINR, formatDate } from '../utils/helpers'

/**
 * A pixel-perfect HTML invoice preview that mirrors the PDF output.
 * Wrapped in forwardRef so it can be used with react-to-print.
 */
const InvoicePreview = forwardRef(function InvoicePreview({ invoice }, ref) {
  if (!invoice) return null

  const sortedItems = [...(invoice.items || [])].sort((a, b) => a.serial_no - b.serial_no)

  return (
    <div
      ref={ref}
      className="bg-white p-8 max-w-3xl mx-auto text-sm text-gray-800 print:shadow-none shadow"
      style={{ fontFamily: 'Arial, sans-serif' }}
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          {invoice.company?.logo_url && (
            <img
              src={invoice.company.logo_url}
              alt="Logo"
              className="w-16 h-16 object-contain"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          )}
          <div>
            <h1 className="text-2xl font-bold text-blue-700">{invoice.company?.name}</h1>
            {invoice.company?.reg_number && (
              <p className="text-xs text-gray-500">Reg. No: {invoice.company.reg_number}</p>
            )}
            {invoice.company?.contact &&
              invoice.company.contact.split('\n').map((line, i) => (
                <p key={i} className="text-xs text-gray-500">{line}</p>
              ))}
          </div>
        </div>
      </div>

      {/* ── Title bar ── */}
      <div className="bg-blue-600 text-white text-center py-2 font-bold text-lg mb-4">
        TAX INVOICE
      </div>

      {/* ── Meta ── */}
      <div className="flex justify-between mb-4 text-xs">
        <div>
          <span className="font-semibold">Invoice No: </span>
          <span>{invoice.invoice_number}</span>
        </div>
        <div>
          <span className="font-semibold">Date: </span>
          <span>{formatDate(invoice.date)}</span>
        </div>
      </div>

      {/* ── Customer ── */}
      <div className="bg-blue-50 border border-gray-200 rounded p-3 mb-4">
        <p className="text-xs font-semibold text-blue-600 mb-1">Bill To:</p>
        <p className="font-bold text-gray-900">{invoice.customer_name}</p>
        {invoice.customer_address.split('\n').map((line, i) => (
          <p key={i} className="text-xs text-gray-600">{line}</p>
        ))}
      </div>

      {/* ── Items Table ── */}
      <table className="w-full border-collapse mb-4">
        <thead>
          <tr className="bg-blue-600 text-white">
            <th className="border border-blue-500 px-2 py-2 text-center w-8">S.No</th>
            <th className="border border-blue-500 px-2 py-2 text-left">Description</th>
            <th className="border border-blue-500 px-2 py-2 text-right w-16">Qty</th>
            <th className="border border-blue-500 px-2 py-2 text-left w-16">Unit</th>
            <th className="border border-blue-500 px-2 py-2 text-right w-20">Rate (₹)</th>
            <th className="border border-blue-500 px-2 py-2 text-right w-20">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((item, idx) => (
            <tr
              key={item.id || idx}
              className={idx % 2 === 0 ? 'bg-white' : 'bg-blue-50'}
            >
              <td className="border border-gray-200 px-2 py-1.5 text-center">{item.serial_no}</td>
              <td className="border border-gray-200 px-2 py-1.5">{item.description}</td>
              <td className="border border-gray-200 px-2 py-1.5 text-right">
                {parseFloat(item.quantity).toLocaleString('en-IN')}
              </td>
              <td className="border border-gray-200 px-2 py-1.5">{item.unit}</td>
              <td className="border border-gray-200 px-2 py-1.5 text-right">
                {parseFloat(item.rate).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
              <td className="border border-gray-200 px-2 py-1.5 text-right font-medium">
                {parseFloat(item.total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ── Totals ── */}
      <div className="flex justify-end mb-3">
        <div className="w-56">
          <div className="flex justify-between px-3 py-1 border border-gray-200 bg-gray-50">
            <span className="font-semibold">Subtotal</span>
            <span>{formatINR(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between px-3 py-1.5 bg-blue-600 text-white font-bold">
            <span>Grand Total</span>
            <span>{formatINR(invoice.total)}</span>
          </div>
        </div>
      </div>

      {/* ── Amount in Words ── */}
      <div className="bg-green-50 border border-green-400 rounded px-3 py-2 mb-6">
        <p className="text-xs text-green-700 italic">
          <span className="font-semibold not-italic">Amount in Words: </span>
          {invoice.amount_words}
        </p>
      </div>

      {/* ── Signature ── */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="border border-gray-200 h-16 flex items-end p-2">
          <p className="text-xs text-gray-400">Customer Signature</p>
        </div>
        <div className="border border-gray-200 h-16 flex items-end justify-end p-2">
          <p className="text-xs font-semibold text-gray-700">For {invoice.company?.name}</p>
        </div>
      </div>

      {/* ── Footer badges ── */}
      {(invoice.footer_notes || invoice.company?.footer_notes) && (
        <>

          <hr className="border-gray-200 mb-3" />
          <div className="flex gap-2 flex-wrap justify-center">
            {(invoice.footer_notes || invoice.company?.footer_notes || '').split(',').map((badge, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-blue-50 border border-blue-300 text-blue-700 text-xs font-semibold rounded"
              >
                {badge.trim()}
              </span>
            ))}
          </div>
        </>
      )}
      <p className="text-center text-xs text-gray-400 mt-3 italic">
        Thank you for your business!
      </p>
    </div>
  )
})

export default InvoicePreview
