import axios from 'axios'

const api = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } })

export const fetchCompanies = () => api.get('/companies/').then((r) => r.data)
export const fetchCompany = (id) => api.get(`/companies/${id}`).then((r) => r.data)
export const createCompany = (data) => api.post('/companies/', data).then((r) => r.data)
export const updateCompany = (id, data) => api.put(`/companies/${id}`, data).then((r) => r.data)
export const deleteCompany = (id) => api.delete(`/companies/${id}`)
