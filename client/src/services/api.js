import axios from 'axios'
import { resolveApiBaseUrl } from '../lib/apiConfig.js'

// Empty = same-origin `/api` (dev proxy, Nginx proxy, or same-domain deploy).
// Set VITE_API_BASE_URL=https://api.example.com for a split-origin API.
export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL)
export const API_HEALTH_URL = `${API_BASE_URL}/health`

// Give slow AI endpoints room to finish, but never spin forever.
// `withCredentials` sends the httpOnly auth cookie on allowed origins.
const api = axios.create({ baseURL: API_BASE_URL, timeout: 180000, withCredentials: true })

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = String(error?.config?.url || '')
    // On auth expiry, send the user to login (but don't loop on auth probes).
    if (status === 401 && !url.includes('/auth/me') && !url.includes('/auth/logout')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search)
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign(`/login?next=${next}`)
      }
    }
    return Promise.reject(error)
  },
)

const messageFrom = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback

export const authAPI = {
  requestOtp:    (data) => api.post('/auth/request-otp', data),
  verifyOtp:     (data) => api.post('/auth/verify-otp', data),
  me:            ()     => api.get('/auth/me'),
  logout:        ()     => api.post('/auth/logout'),
  updateProfile: (data) => api.patch('/auth/profile', data),
}

export const profileAPI = {
  get: () => api.get('/profile'),
  update: (data) => api.patch('/profile', data),
  saveResume: (data) => api.put('/profile/resume', data),
  updateProjects: (projectItems) => api.patch('/profile/projects', { projectItems }),
  deleteResume: () => api.delete('/profile/resume'),
  deleteAccount: () => api.delete('/profile'),
}

export const historyAPI = {
  list: (params) => api.get('/history', { params }),
}

export const dashboardAPI = {
  get: () => api.get('/dashboard', { timeout: 20000 }),
  getGoal: () => api.get('/dashboard/goal'),
  updateGoal: (weeklyGoal) => api.put('/dashboard/goal', { weeklyGoal }),
  discardActive: (kind, id) => api.delete(`/dashboard/active/${kind}/${id}`),
}

export const resumeAPI = {
  // Do NOT set Content-Type manually for FormData; the browser/axios must add the multipart boundary.
  parse: (formData) => api.post('/resume/parse', formData),
}

export const testAPI = {
  generate:  (data)                  => api.post('/test/generate', data),
  getSession: (sessionId)            => api.get(`/test/${sessionId}`),
  submit:    (sessionId, data)       => api.post(`/test/${sessionId}/submit`, data),
  getStatus: (sessionId)             => api.get(`/test/${sessionId}/status`),
}

export const resultsAPI = {
  get: (sessionId) => api.get(`/results/${sessionId}`),
}

export const atsAPI = {
  check: (formData) => api.post('/ats/check', formData, { timeout: 120000 }),
  list: () => api.get('/ats/reports'),
  get: (id) => api.get(`/ats/reports/${id}`),
  remove: (id) => api.delete(`/ats/reports/${id}`),
  generateDraft: (id, data = {}) => api.post(`/ats/reports/${id}/draft`, data, { timeout: 120000 }),
  updateDraft: (id, data) => api.patch(`/ats/reports/${id}/draft`, data),
  updateChange: (id, changeId, status) => api.patch(`/ats/reports/${id}/draft/changes/${changeId}`, { status }),
  recheck: (id, data = {}) => api.post(`/ats/reports/${id}/recheck`, data, { timeout: 120000 }),
}

export const practiceAPI = {
  list: (params) => api.get('/practice', { params }),
  get: (id) => api.get(`/practice/${id}`),
  review: (id, answer) => api.post(`/practice/${id}/review`, { answer }),
}

export const jdAPI = {
  analyze: (formData) => api.post('/jd/analyze', formData, { timeout: 120000 }),
  generateTest: (data) => api.post('/jd/generate-test', data, { timeout: 180000 }),
}

export const projectDeepDiveAPI = {
  list: () => api.get('/project-deepdive/reports'),
  followUps: (data) => api.post('/project-deepdive/followups', data, { timeout: 90000 }),
  report: (data) => api.post('/project-deepdive/report', data, { timeout: 120000 }),
}

export const voiceAPI = {
  // Audio is sent as multipart so the browser can stream the recording blob.
  transcribe: (blob, durationSec = 0, options = {}) => {
    const formData = new FormData()
    const type = String(blob?.type || 'audio/webm').split(';')[0] || 'audio/webm'
    const extension = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : type.includes('wav') ? 'wav' : 'webm'
    formData.append('audio', blob, `answer.${extension}`)
    formData.append('durationSec', String(Math.max(0, Math.round(durationSec))))
    return api.post('/voice/transcribe', formData, { timeout: 180000, signal: options.signal })
  },
}

export const hrAPI = {
  evaluate: (data) => api.post('/hr/evaluate', data, { timeout: 90000 }),
}

export const followUpAPI = {
  list: (params) => api.get('/followup', { params }),
  start: (data) => api.post('/followup/start', data, { timeout: 120000 }),
  get: (id) => api.get(`/followup/${id}`),
  answer: (id, data) => api.post(`/followup/${id}/answer`, data, { timeout: 90000 }),
  hint: (id) => api.post(`/followup/${id}/hint`, {}, { timeout: 60000 }),
  end: (id) => api.post(`/followup/${id}/end`, {}, { timeout: 120000 }),
}

export { messageFrom }
