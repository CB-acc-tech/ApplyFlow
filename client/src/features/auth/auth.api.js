import { apiClient } from '../../lib/axios.js';

export const authApi = {
  async me() {
    const res = await apiClient.get('/auth/me');
    return res.data.data.user;
  },

  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.data.user;
  },

  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data.user;
  },

  async logout() {
    const res = await apiClient.post('/auth/logout');
    return res.data;
  },
};
