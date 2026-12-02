import api from './client';

export const postsApi = {
  list: (params) => api.get('/posts', { params }).then((r) => r.data),
  getBySlug: (slug) => api.get(`/posts/${slug}`).then((r) => r.data.data.post),
  create: (data) => api.post('/posts', data).then((r) => r.data.data.post),
  update: (id, data) => api.patch(`/posts/${id}`, data).then((r) => r.data.data.post),
  remove: (id) => api.delete(`/posts/${id}`),
};

export const commentsApi = {
  list: (postId, params) => api.get(`/posts/${postId}/comments`, { params }).then((r) => r.data),
  create: (postId, content) =>
    api.post(`/posts/${postId}/comments`, { content }).then((r) => r.data.data.comment),
  update: (id, content) => api.patch(`/comments/${id}`, { content }).then((r) => r.data.data.comment),
  remove: (id) => api.delete(`/comments/${id}`),
};
