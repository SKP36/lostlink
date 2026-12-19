import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lostlink_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Network error. Please verify the backend server is running.');
    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.errors = error.response?.data?.errors || null;
    return Promise.reject(normalized);
  }
);

export default api;
