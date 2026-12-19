import { api } from './client';

export const authApi = {
  fetchCsrf: () => api.get('/api/auth/csrf'),
  me: () => api.get('/api/auth/me'),
  login: (payload) => api.post('/api/auth/login', payload),
  register: (payload) => api.post('/api/auth/register', payload),
  logout: () => api.post('/api/auth/logout', {})
};
