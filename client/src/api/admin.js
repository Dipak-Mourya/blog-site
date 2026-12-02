import api from './client';

export const adminApi = {
  stats: () => api.get('/admin/stats').then((r) => r.data.data),
  users: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data).then((r) => r.data.data.user),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  posts: (params) => api.get('/admin/posts', { params }).then((r) => r.data),
  restorePost: (id) => api.patch(`/admin/posts/${id}/restore`),
  comments: (params) => api.get('/admin/comments', { params }).then((r) => r.data),
  activity: (params) => api.get('/admin/activity', { params }).then((r) => r.data),
};
