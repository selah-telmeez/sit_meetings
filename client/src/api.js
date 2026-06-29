// client/src/api.js
import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('slt_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('slt_token');
      localStorage.removeItem('slt_user');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

export const login           = (u, p)   => api.post('/auth/login', { username: u, password: p });
export const getMe           = ()        => api.get('/auth/me');
export const getMembers      = ()        => api.get('/members');
export const getMeetings     = (p)       => api.get('/meetings', { params: p });
export const getMeeting      = (id)      => api.get(`/meetings/${id}`);
export const createMeeting   = (d)       => api.post('/meetings', d);
export const updateMeeting   = (id, d)   => api.put(`/meetings/${id}`, d);
export const deleteMeeting   = (id)      => api.delete(`/meetings/${id}`);
export const getAnalytics    = (p)       => api.get('/meetings/analytics', { params: p });

export default api;
