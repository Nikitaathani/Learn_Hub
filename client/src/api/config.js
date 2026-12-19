import { api } from './client';

export const configApi = {
  getConfig: () => api.get('/api/config'),
  getHome: () => api.get('/api/home')
};
