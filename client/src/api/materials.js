import { api, uploadWithProgress, buildQuery } from './client';

export const materialsApi = {
  list: (params) => api.get(`/api/materials${buildQuery(params)}`),
  get: (id) => api.get(`/api/materials/${id}`),
  getEdit: (id) => api.get(`/api/materials/${id}/edit`),
  mine: () => api.get('/api/materials/mine'),
  update: (id, payload) => api.post(`/api/materials/${id}/edit`, payload),
  remove: (id) => api.post(`/api/materials/${id}/delete`, {}),
  upload: (formData, onProgress) => uploadWithProgress('/api/materials', formData, onProgress),
  viewUrl: (id) => `/api/materials/${id}/view`,
  downloadUrl: (id) => `/api/materials/${id}/download`
};
