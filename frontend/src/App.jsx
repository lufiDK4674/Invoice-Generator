import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { FileText, PlusCircle, List, Building2 } from 'lucide-react'

import InvoiceListPage from './pages/InvoiceListPage'
import CreateInvoicePage from './pages/CreateInvoicePage'
import InvoiceDetailPage from './pages/InvoiceDetailPage'
import EditInvoicePage from './pages/EditInvoicePage'
import CompanyListPage from './pages/CompanyListPage'
import CompanyFormPage from './pages/CompanyFormPage'

function Navbar() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-600 hover:bg-gray-100'
    }`

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <FileText className="text-blue-600" size={22} />
            <span className="font-bold text-gray-900 text-lg tracking-tight">InvoiceGen</span>
          </div>
          <nav className="flex items-center gap-1">
            <NavLink to="/invoices" className={linkClass}>
              <List size={16} />
              Invoices
            </NavLink>
            <NavLink to="/invoices/new" className={linkClass}>
              <PlusCircle size={16} />
              New Invoice
            </NavLink>
            <NavLink to="/companies" className={linkClass}>
              <Building2 size={16} />
              Companies
            </NavLink>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/invoices" replace />} />
          <Route path="/invoices" element={<InvoiceListPage />} />
          <Route path="/invoices/new" element={<CreateInvoicePage />} />
          <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="/invoices/:id/edit" element={<EditInvoicePage />} />
          <Route path="/companies" element={<CompanyListPage />} />
          <Route path="/companies/new" element={<CompanyFormPage />} />
          <Route path="/companies/:id/edit" element={<CompanyFormPage />} />
        </Routes>
      </main>
      <Toaster position="top-right" />
    </BrowserRouter>
  )
}
