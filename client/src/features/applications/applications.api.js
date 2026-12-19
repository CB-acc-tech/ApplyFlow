import { apiClient } from '../../lib/axios.js';

function cleanParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export const applicationsApi = {
  async list(params) {
    const res = await apiClient.get('/applications', { params: cleanParams(params) });
    return {
      items: res.data.data,
      pagination: res.data.pagination,
    };
  },

  async create(payload) {
    const res = await apiClient.post('/applications', payload);
    return res.data.data;
  },

  async update({ id, payload }) {
    const res = await apiClient.patch(`/applications/${id}`, payload);
    return res.data.data;
  },

  async updateStatus({ id, status }) {
    const res = await apiClient.patch(`/applications/${id}/status`, { status });
    return res.data.data;
  },

  async remove(id) {
    const res = await apiClient.delete(`/applications/${id}`);
    return res.data.data;
  },

  async getBoard(params) {
    const res = await apiClient.get('/applications/board', { params: cleanParams(params) });
    return res.data.data;
  },

  async getFollowUps() {
    const res = await apiClient.get('/applications/follow-ups');
    return res.data.data;
  },

  async exportCsv(params) {
    const res = await apiClient.get('/applications/export', {
      params: cleanParams(params),
      responseType: 'blob',
    });
    const disposition = res.headers['content-disposition'] || '';
    const match = /filename="?([^";]+)"?/.exec(disposition);
    const filename = match?.[1] || 'applyflow-applications.csv';
    return { blob: res.data, filename };
  },
};

export const dashboardApi = {
  async getSummary() {
    const res = await apiClient.get('/dashboard/summary');
    return res.data.data;
  },
};
