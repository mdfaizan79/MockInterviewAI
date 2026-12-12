import axios from 'axios'

// Give slow AI endpoints room to finish, but never spin forever.
// `withCredentials` sends the httpOnly auth cookie (same-origin via Vite proxy).
const api = axios.create({ baseURL: '/api', timeout: 180000, withCredentials: true })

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
}

export const historyAPI = {
  list: (params) => api.get('/history', { params }),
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

export { messageFrom }
