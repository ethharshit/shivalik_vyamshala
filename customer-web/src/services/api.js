import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('svg_customer_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  async error => {
    const originalReq = error.config;
    if (error.response?.status === 401 && !originalReq._retry && error.response.data?.code === 'TOKEN_EXPIRED') {
      originalReq._retry = true;
      try {
        const refreshToken = localStorage.getItem('svg_customer_refresh_token');
        const r = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        localStorage.setItem('svg_customer_access_token', r.data.accessToken);
        originalReq.headers.Authorization = `Bearer ${r.data.accessToken}`;
        return api(originalReq);
      } catch (e) {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth (customer)
export const sendOTP = (phone) => api.post('/auth/send-otp', { phone, userType: 'customer' });
export const verifyOTP = (phone, code) => api.post('/auth/verify-otp', { phone, code, userType: 'customer' });
export const me = () => api.get('/auth/me');

// Member self-data
export const getMyProfile = (id) => api.get(`/members/${id}`);
export const getMyStreak = (id) => api.get(`/streaks/${id}`);
export const getMyCalendar = (id) => api.get(`/streaks/${id}/calendar`);
export const getMyStats = (id) => api.get(`/streaks/${id}/stats`);
export const getMyBMI = (id) => api.get(`/bmi/${id}`);
export const getMyDiet = (id) => api.get(`/diet/${id}`);
export const getMyPayments = (params) => api.get('/payments', { params });
export const leaderboard = () => api.get('/leaderboard');

// Quote of day
export const quoteOfDay = () => api.get('/quotes/today');

// Offers
export const listActiveOffers = () => api.get('/offers/active');

// Notifications / Messages
export const myAlerts = () => api.get('/alerts/my');
export const myMessages = () => api.get('/messages');
export const markMessageRead = (id) => api.put(`/messages/${id}/read`);
export const requestRenewal = () => api.post('/alerts/renewal-request');

// Holidays
export const upcomingHolidays = () => api.get('/holidays/upcoming');

// Unread counts
export const unreadMessagesCount = () => api.get('/messages/unread/count');
export const unreadAlertsCount = () => api.get('/alerts/unread-count');

// Feedback
export const submitFeedback = (data) => api.post('/feedback', data);
export const myFeedback = () => api.get('/feedback/my');

// Announcements
export const activeAnnouncements = () => api.get('/announcements/active');

export default api;
