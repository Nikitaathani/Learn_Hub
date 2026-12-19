import { api, buildQuery } from './client';

export const quizzesApi = {
  list: (params) => api.get(`/api/quizzes${buildQuery(params)}`),
  get: (id) => api.get(`/api/quizzes/${id}`),
  create: (payload) => api.post('/api/quizzes', payload),
  update: (id, payload) => api.post(`/api/quizzes/${id}/edit`, payload),
  remove: (id) => api.post(`/api/quizzes/${id}/delete`, {}),
  attempt: (id, payload) => api.post(`/api/quizzes/${id}/attempt`, payload),
  myAttempts: () => api.get('/api/attempts'),
  results: (attemptId) => api.get(`/api/attempts/${attemptId}/results`)
};
