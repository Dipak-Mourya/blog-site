import api from './client';

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data.data),
  social: (idToken) => api.post('/auth/social', { idToken }).then((r) => r.data.data),
  logout: () => api.post('/auth/logout'),
};
