import { api, buildQuery } from './client';

export const adminApi = {
  dashboard: (tab) => api.get(`/api/admin/dashboard${buildQuery({ tab })}`),
  approve: (id) => api.post(`/api/admin/materials/${id}/approve`, {}),
  reject: (id, reason) => api.post(`/api/admin/materials/${id}/reject`, { rejection_reason: reason }),
  toggleUser: (id) => api.post(`/api/admin/users/${id}/toggle-status`, {})
};
