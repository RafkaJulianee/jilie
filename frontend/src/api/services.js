import apiClient from './client';

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
  googleRedirect: () => apiClient.get('/auth/google/redirect').then((r) => r.data),
  resendVerification: () => apiClient.post('/auth/email/resend').then((r) => r.data),
  completeSafetyGate: (payload) => apiClient.post('/auth/safety-verification', payload).then((r) => r.data),
};

export const regionApi = {
  countries: () => apiClient.get('/regions/countries').then((r) => r.data.data),
  provinces: (countryId) => apiClient.get(`/regions/countries/${countryId}/provinces`).then((r) => r.data.data),
  cities: (provinceId) => apiClient.get(`/regions/provinces/${provinceId}/cities`).then((r) => r.data.data),
};

export const profileApi = {
  get: () => apiClient.get('/profile').then((r) => r.data),
  update: (payload) => apiClient.put('/profile', payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiClient.post('/profile/avatar', formData).then((r) => r.data);
  },
  deleteAvatar: () => apiClient.delete('/profile/avatar').then((r) => r.data),
  updatePrivacy: (payload) => apiClient.put('/profile/privacy', payload).then((r) => r.data),
  acknowledgeMediaConsent: () => apiClient.post('/profile/media-consent', { accepted: true }).then((r) => r.data),
};

export const safetyApi = {
  report: (payload) => apiClient.post('/reports', payload).then((r) => r.data),
  blocks: () => apiClient.get('/blocks').then((r) => r.data.data),
  block: (payload) => apiClient.post('/blocks', payload).then((r) => r.data),
  unblock: (blockedUserId) => apiClient.delete(`/blocks/${blockedUserId}`).then((r) => r.data),
  iceServers: () => apiClient.get('/webrtc/ice-servers').then((r) => r.data),
  recentSessions: () => apiClient.get('/sessions/recent').then((r) => r.data.data),
};

export const adminApi = {
  stats: () => apiClient.get('/admin/stats').then((r) => r.data),
  users: (params) => apiClient.get('/admin/users', { params }).then((r) => r.data),
  userDetail: (id) => apiClient.get(`/admin/users/${id}`).then((r) => r.data.data),
  updateUserStatus: (id, payload) => apiClient.patch(`/admin/users/${id}/status`, payload).then((r) => r.data),
  reports: (params) => apiClient.get('/admin/reports', { params }).then((r) => r.data),
  reportDetail: (id) => apiClient.get(`/admin/reports/${id}`).then((r) => r.data.data),
  reviewReport: (id, payload) => apiClient.patch(`/admin/reports/${id}`, payload).then((r) => r.data),
  countries: () => apiClient.get('/admin/regions/countries').then((r) => r.data.data),
  createCountry: (payload) => apiClient.post('/admin/regions/countries', payload).then((r) => r.data),
  updateCountry: (id, payload) => apiClient.put(`/admin/regions/countries/${id}`, payload).then((r) => r.data),
  deleteCountry: (id) => apiClient.delete(`/admin/regions/countries/${id}`).then((r) => r.data),
  provinces: (countryId) => apiClient.get('/admin/regions/provinces', { params: countryId ? { country_id: countryId } : {} }).then((r) => r.data.data),
  createProvince: (payload) => apiClient.post('/admin/regions/provinces', payload).then((r) => r.data),
  updateProvince: (id, payload) => apiClient.put(`/admin/regions/provinces/${id}`, payload).then((r) => r.data),
  deleteProvince: (id) => apiClient.delete(`/admin/regions/provinces/${id}`).then((r) => r.data),
  cities: (provinceId) => apiClient.get('/admin/regions/cities', { params: provinceId ? { province_id: provinceId } : {} }).then((r) => r.data.data),
  createCity: (payload) => apiClient.post('/admin/regions/cities', payload).then((r) => r.data),
  updateCity: (id, payload) => apiClient.put(`/admin/regions/cities/${id}`, payload).then((r) => r.data),
  deleteCity: (id) => apiClient.delete(`/admin/regions/cities/${id}`).then((r) => r.data),
};
