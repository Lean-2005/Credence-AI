import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL: BASE_URL,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('credence_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function analyzeContent({ text, url, imageFile }) {
  if (imageFile) {
    const form = new FormData()
    if (text) form.append('text', text)
    if (url) form.append('url', url)
    form.append('image', imageFile)
    const { data } = await api.post('/analyze', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  }
  const { data } = await api.post('/analyze', { text, url })
  return data
}

export async function fetchStats() {
  const { data } = await api.get('/stats')
  return data
}

export async function fetchSourcesSample() {
  const { data } = await api.get('/sources')
  return data
}

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload)
  return data
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload)
  return data
}

export async function fetchMe() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function fetchHistory(page = 1) {
  const { data } = await api.get(`/history?page=${page}`)
  return data
}

export async function fetchHistoryItem(id) {
  const { data } = await api.get(`/history/${id}`)
  return data
}

export async function deleteHistoryItem(id) {
  const { data } = await api.delete(`/history/${id}`)
  return data
}
