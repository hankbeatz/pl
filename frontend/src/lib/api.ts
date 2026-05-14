import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('pl_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('pl_token');
      localStorage.removeItem('pl_user');
      window.location.href = '/auth/login';
    }
    return Promise.reject(err);
  },
);

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (data: any) =>
    api.post('/auth/register', data).then((r) => r.data),
  me: () => api.get('/users/me').then((r) => r.data),
};

// Stores
export const storesApi = {
  getMyStores: () => api.get('/stores').then((r) => r.data),
  getAll: () => api.get('/stores/all').then((r) => r.data),
  create: (data: any) => api.post('/stores', data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/stores/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/stores/${id}`),
  assignOc: (storeId: string, ocUserId: string) =>
    api.post(`/stores/${storeId}/assign-oc`, { ocUserId }).then((r) => r.data),
};

// P&L
export const pnlApi = {
  getAll: (params?: any) => api.get('/pnl', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/pnl/${id}`).then((r) => r.data),
  saveDraft: (data: any) => api.post('/pnl/draft', data).then((r) => r.data),
  submit: (id: string) => api.post(`/pnl/${id}/submit`).then((r) => r.data),
  ocApprove: (id: string, comment?: string) =>
    api.post(`/pnl/${id}/oc-approve`, { comment }).then((r) => r.data),
  ocReject: (id: string, comment?: string) =>
    api.post(`/pnl/${id}/oc-reject`, { comment }).then((r) => r.data),
  headApprove: (id: string, comment?: string) =>
    api.post(`/pnl/${id}/head-approve`, { comment }).then((r) => r.data),
  headReject: (id: string, comment?: string) =>
    api.post(`/pnl/${id}/head-reject`, { comment }).then((r) => r.data),
  getApprovals: (id: string) => api.get(`/pnl/${id}/approvals`).then((r) => r.data),
};

// Dashboard
export const dashboardApi = {
  getKpis: (params?: any) => api.get('/dashboard/kpis', { params }).then((r) => r.data),
  getMonthlyTrend: (year: number) =>
    api.get('/dashboard/monthly-trend', { params: { year } }).then((r) => r.data),
  getStoreComparison: (year: number, month?: number) =>
    api.get('/dashboard/store-comparison', { params: { year, month } }).then((r) => r.data),
  getCostBreakdown: (year: number, storeId?: string) =>
    api.get('/dashboard/cost-breakdown', { params: { year, storeId } }).then((r) => r.data),
  getAdminStats: () => api.get('/dashboard/admin-stats').then((r) => r.data),
  getUnderperforming: (year: number, month?: number) =>
    api.get('/dashboard/underperforming', { params: { year, month } }).then((r) => r.data),
};

// Notifications
export const notificationsApi = {
  getAll: () => api.get('/notifications').then((r) => r.data),
  getUnreadCount: () => api.get('/notifications/unread-count').then((r) => r.data),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// Users
export const usersApi = {
  getAll: (role?: string) => api.get('/users', { params: { role } }).then((r) => r.data),
  create: (data: any) => api.post('/users', data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data).then((r) => r.data),
  deactivate: (id: string) => api.delete(`/users/${id}`),
};

// System Config
export const configApi = {
  getAll: () => api.get('/system-config').then((r) => r.data),
  bulkUpdate: (configs: { key: string; value: number }[]) =>
    api.put('/system-config', { configs }).then((r) => r.data),
};

// Export
export const exportApi = {
  exportExcel: (params?: any) => {
    return api.get('/export/excel', {
      params,
      responseType: 'blob',
    }).then((r) => {
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pnl-export-${Date.now()}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    });
  },
};
