import axios from 'axios';

const configuredApiOrigin = import.meta.env.VITE_API_ORIGIN?.replace(/\/$/, '');
const sameOrigin = typeof window !== 'undefined' ? window.location.origin : '';
const API_BASE = configuredApiOrigin ? `${configuredApiOrigin}/api` : '/api';
export const API_ORIGIN = configuredApiOrigin || sameOrigin;

export const getUploadUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
};

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.setItem('sessionExpired', 'true');
      sessionStorage.setItem('returnTo', window.location.pathname);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    if (!error.response) {
      error.userMessage = 'Network error. Please check your connection and try again.';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ──────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

// ─── Bins ──────────────────────────────────────────────
export const binAPI = {
  getAll: (params) => api.get('/bins', { params }),
  getById: (id) => api.get(`/bins/${id}`),
  create: (data) => api.post('/bins', data),
  update: (id, data) => api.put(`/bins/${id}`, data),
  delete: (id) => api.delete(`/bins/${id}`),
  getHistory: (id) => api.get(`/bins/${id}/history`),
  collect: (id) => api.post(`/bins/${id}/collect`),
};

// ─── Reports ───────────────────────────────────────────
export const reportAPI = {
  create: (formData) => api.post('/reports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAll: (params) => api.get('/reports', { params }),
  getMine: () => api.get('/reports/mine'),
  getById: (id) => api.get(`/reports/${id}`),
  updateStatus: (id, status) => api.put(`/reports/${id}/status`, { status }),
};

// ─── Routes ────────────────────────────────────────────
export const routeAPI = {
  plan: (data) => api.post('/routes/plan', data),
  getAll: (params) => api.get('/routes', { params }),
  getById: (id) => api.get(`/routes/${id}`),
  updateStatus: (id, status) => api.put(`/routes/${id}/status`, { status }),
  completeStop: (id, order) => api.put(`/routes/${id}/stops/${order}/complete`),
};

// ─── Analytics ─────────────────────────────────────────
export const analyticsAPI = {
  getSummary: () => api.get('/analytics/summary'),
  getTrends: (days) => api.get('/analytics/trends', { params: { days } }),
  getReportStats: () => api.get('/analytics/reports'),
  getHeatmap: () => api.get('/analytics/heatmap'),
};

// ─── Notifications ─────────────────────────────────────
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// ─── Users ─────────────────────────────────────────────
export const userAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
  getAll: () => api.get('/users'),
};

export default api;
