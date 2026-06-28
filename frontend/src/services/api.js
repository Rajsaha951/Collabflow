import axios from 'axios';
import { API_URL } from '../constants/index.js';

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

// Attach access token to every request
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('cf_access');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auto-refresh on 401 — retries the original request once with a new token
let isRefreshing = false;
let refreshQueue = []; // pending requests waiting for new token

api.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const original = err.config;

    // Only attempt refresh on 401, once per request, and not on the refresh endpoint itself
    if (
      err.response?.status === 401 &&
      !original._retried &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retried = true;

      if (isRefreshing) {
        // Queue this request until the token refresh completes
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      isRefreshing = true;
      const refreshToken = localStorage.getItem('cf_refresh');

      if (!refreshToken) {
        // No refresh token — clear auth and redirect to login
        localStorage.removeItem('cf_access');
        localStorage.removeItem('cf_refresh');
        isRefreshing = false;
        window.dispatchEvent(new Event('cf:session-expired'));
        return Promise.reject(new Error('Session expired. Please sign in again.'));
      }

      try {
        const res = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
        const newToken = res.data?.data?.accessToken;
        if (!newToken) throw new Error('No token in refresh response');

        localStorage.setItem('cf_access', newToken);

        // Flush queued requests
        refreshQueue.forEach(({ resolve }) => resolve(newToken));
        refreshQueue = [];

        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch (refreshErr) {
        localStorage.removeItem('cf_access');
        localStorage.removeItem('cf_refresh');
        refreshQueue.forEach(({ reject }) => reject(refreshErr));
        refreshQueue = [];
        window.dispatchEvent(new Event('cf:session-expired'));
        return Promise.reject(new Error('Session expired. Please sign in again.'));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(new Error(err.response?.data?.message || err.message || 'Request failed'));
  }
);

export const projectsApi = {
  getAll:           (params = {})   => api.get('/api/projects', { params }),
  getById:          (id)             => api.get(`/api/projects/${id}`),
  create:           (data)           => api.post('/api/projects', data),
  update:           (id, data)       => api.put(`/api/projects/${id}`, data),
  delete:           (id)             => api.delete(`/api/projects/${id}`),
  addCollaborator:  (id, data)       => api.post(`/api/projects/${id}/collaborators`, data),
  removeCollaborator:(id, collabId)  => api.delete(`/api/projects/${id}/collaborators/${collabId}`),
  getActivity:      (id, params={})  => api.get(`/api/projects/${id}/activity`, { params }),
};

export const aiApi = {
  complete:  (prompt, context = '', history = []) => api.post('/api/ai/complete', { prompt, context, history }),
  summarize: (text)              => api.post('/api/ai/summarize', { text }),
  toDiagram: (text)              => api.post('/api/ai/suggest-diagram', { text }),
  improve:   (text, tone)        => api.post('/api/ai/improve', { text, tone }),
};

export const authApi = {
  register: (data) => api.post('/api/auth/register', data),
  login:    (data) => api.post('/api/auth/login', data),
  refresh:  (refreshToken) => api.post('/api/auth/refresh', { refreshToken }),
  me:       ()     => api.get('/api/auth/me'),
};

// ── Additional project collaboration endpoints ─────────────────────────────
projectsApi.invite      = (id, email, role) => api.post(`/api/projects/${id}/invite`, { email, role });
projectsApi.joinByToken = (token)            => api.post(`/api/projects/join/${token}`);
projectsApi.searchUser  = (email)            => api.get('/api/projects/users/search', { params: { email } });
