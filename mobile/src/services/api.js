import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = 'http://10.0.2.2:4000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('svg_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const sendOTP = (phone) => api.post('/auth/send-otp', { phone, userType: 'customer' });
export const verifyOTP = (phone, code) => api.post('/auth/verify-otp', { phone, code, userType: 'customer' });
export const me = () => api.get('/auth/me');

// Member
export const getMember = (id) => api.get(`/members/${id}`);

// BMI / Diet
export const getBMIHistory = (id) => api.get(`/bmi/${id}`);
export const getDiet = (id) => api.get(`/diet/${id}`);

// Streaks & attendance
export const getStreak = (id) => api.get(`/streaks/${id}`);
export const getStreakStats = (id) => api.get(`/streaks/${id}/stats`);
export const getCalendar = (id, month) => api.get(`/streaks/${id}/calendar`, { params: { month } });
export const checkIn = (id) => api.post('/attendance/checkin', { customer_id: id });
export const useFreezePass = (id) => api.post('/attendance/use-freeze', { customer_id: id });
export const leaderboard = (branch_id) => api.get('/leaderboard', { params: { branch_id } });

// Payments
export const listPayments = (id) => api.get('/payments', { params: { customer_id: id } });

// Quotes
export const quoteOfDay = () => api.get('/quotes/today');

// Messages
export const listMessages = () => api.get('/messages');
export const markRead = (id) => api.put(`/messages/${id}/read`);
export const unreadCount = () => api.get('/messages/unread/count');

// Exercises
export const getExercises = (id) => api.get(`/exercises/${id}`);
export const exerciseSummary = (id) => api.get(`/exercises/${id}/summary`);

// Offers
export const listActiveOffers = () => api.get('/offers/active');

// Alerts / Notifications
export const myAlerts = () => api.get('/alerts/my');
export const unreadAlerts = () => api.get('/alerts/unread-count');
export const markAlertRead = (id) => api.put(`/alerts/${id}/read`);
export const requestRenewal = () => api.post('/alerts/renewal-request');

// Quote of the day
export const quoteOfDay = () => api.get('/quotes/today');

// Holidays / Closures (visible to customers)
export const upcomingHolidays = () => api.get('/holidays/upcoming');

// Feedback
export const submitFeedback = (data) => api.post('/feedback', data);
export const myFeedback = () => api.get('/feedback/my');

export default api;
