import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, STORAGE_KEYS } from '../constants/config';
import { getToken } from './storage';

let activeBaseUrl = API_BASE_URL;

const client = axios.create({
  baseURL: activeBaseUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Load any user-customized backend URL on startup
AsyncStorage.getItem(STORAGE_KEYS.API_URL)
  .then((saved) => {
    if (saved && saved.trim()) {
      activeBaseUrl = saved.trim().replace(/\/$/, '');
      client.defaults.baseURL = activeBaseUrl;
    }
  })
  .catch(() => {});

export function getActiveApiUrl() {
  return activeBaseUrl;
}

export async function setCustomApiUrl(url) {
  const cleaned = (url || '').trim().replace(/\/$/, '') || API_BASE_URL;
  activeBaseUrl = cleaned;
  client.defaults.baseURL = cleaned;
  await AsyncStorage.setItem(STORAGE_KEYS.API_URL, cleaned);
  return cleaned;
}

let onUnauthorizedCallback = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

client.interceptors.request.use(async (config) => {
  config.baseURL = activeBaseUrl;
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && onUnauthorizedCallback && !error.config?.url?.includes('/auth/login')) {
      onUnauthorizedCallback();
    }
    const apiErr = error.response?.data?.error;
    const message = apiErr?.message || (error.message === 'Network Error'
      ? `Cannot reach server (${activeBaseUrl}). Check Server URL settings or make sure the backend is running.`
      : error.message || 'Something went wrong');
    const enhanced = new Error(message);
    enhanced.status = status;
    enhanced.code = apiErr?.code;
    enhanced.details = apiErr?.details;
    return Promise.reject(enhanced);
  }
);

export const api = {
  auth: {
    register: (body) => client.post('/auth/register', body),
    login: (body) => client.post('/auth/login', body),
    me: () => client.get('/auth/me'),
    logout: () => client.post('/auth/logout'),
  },
  carbon: {
    factors: (category) => client.get('/carbon/factors', { params: category ? { category } : {} }),
    calculate: (body) => client.post('/carbon/calculate', body),
    summary: () => client.get('/carbon/summary'),
    dashboard: () => client.get('/carbon/dashboard'),
  },
  activities: {
    create: (body) => client.post('/activities', body),
    list: (params) => client.get('/activities', { params }),
    getOne: (id) => client.get(`/activities/${id}`),
    update: (id, body) => client.put(`/activities/${id}`, body),
    remove: (id) => client.delete(`/activities/${id}`),
  },
  challenges: {
    list: (type) => client.get('/challenges', { params: type ? { type } : {} }),
    history: () => client.get('/challenges/history'),
    getOne: (id) => client.get(`/challenges/${id}`),
    join: (id) => client.post(`/challenges/${id}/join`),
    claim: (id) => client.post(`/challenges/${id}/claim`),
  },
  gamification: {
    profile: () => client.get('/gamification/profile'),
    achievements: () => client.get('/gamification/achievements'),
    pointsHistory: (params) => client.get('/gamification/points-history', { params }),
  },
  leaderboard: {
    global: () => client.get('/leaderboard/global'),
    weekly: () => client.get('/leaderboard/weekly'),
  },
  analytics: {
    daily: (days = 7) => client.get('/analytics/daily', { params: { days } }),
    weekly: (weeks = 8) => client.get('/analytics/weekly', { params: { weeks } }),
    monthly: (months = 6) => client.get('/analytics/monthly', { params: { months } }),
    categories: (period = 'month') => client.get('/analytics/categories', { params: { period } }),
  },
  users: {
    getProfile: () => client.get('/users/profile'),
    updateProfile: (body) => client.put('/users/profile', body),
    changePassword: (body) => client.put('/users/password', body),
  },
};
