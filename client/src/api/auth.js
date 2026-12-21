import { api } from './client';

export const authApi = {
  me: () => api.get('/api/auth/me'),
  login: (payload) => api.post('/api/auth/login', payload),
  register: (payload) => api.post('/api/auth/register', payload),
  logout: () => api.post('/api/auth/logout', {})
};
