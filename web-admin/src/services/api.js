import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('svg_access_token');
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
        const refreshToken = localStorage.getItem('svg_refresh_token');
        const r = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        localStorage.setItem('svg_access_token', r.data.accessToken);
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

// Auth
export const sendOTP = (phone, userType = 'staff') => api.post('/auth/send-otp', { phone, userType });
export const verifyOTP = (phone, code, userType = 'staff') => api.post('/auth/verify-otp', { phone, code, userType });
export const me = () => api.get('/auth/me');

// Branches
export const listBranches = () => api.get('/branches');
export const createBranch = (data) => api.post('/branches', data);
export const updateBranch = (id, data) => api.put(`/branches/${id}`, data);

// Members
export const listMembers = (params) => api.get('/members', { params });
export const getPendingMembers = () => api.get('/members/pending');
export const getMember = (id) => api.get(`/members/${id}`);
export const createMember = (data) => api.post('/members', data);
export const updateMember = (id, data) => api.put(`/members/${id}`, data);
export const approveMember = (id) => api.post(`/members/${id}/approve`);

// Pricing
export const listPricing = (params) => api.get('/pricing', { params });
export const createPlan = (data) => api.post('/pricing', data);
export const updatePlan = (id, data) => api.put(`/pricing/${id}`, data);
export const priceHistory = (id) => api.get(`/pricing/${id}/history`);

// Payments
export const listPayments = (params) => api.get('/payments', { params });
export const recordPayment = (data) => api.post('/payments', data);
export const getPayment = (id) => api.get(`/payments/${id}`);
export const todayCollection = () => api.get('/payments/today');

// BMI
export const addBMI = (data) => api.post('/bmi', data);
export const getBMIHistory = (id) => api.get(`/bmi/${id}`);

// Diet
export const upsertDiet = (data) => api.post('/diet', data);
export const getDiet = (id) => api.get(`/diet/${id}`);

// Attendance / Streaks (NEW)
export const checkIn = (customer_id) => api.post('/attendance/checkin', { customer_id });
export const useFreeze = (customer_id) => api.post('/attendance/use-freeze', { customer_id });
export const getAttendance = (id, params) => api.get(`/attendance/${id}`, { params });
export const getStreak = (id) => api.get(`/streaks/${id}`);
export const getStreakStats = (id) => api.get(`/streaks/${id}/stats`);
export const getCalendar = (id, month) => api.get(`/streaks/${id}/calendar`, { params: { month } });
export const leaderboard = (branch_id) => api.get('/leaderboard', { params: { branch_id } });

// Dashboard
export const dashboardStats = () => api.get('/dashboard/stats');
export const expiringMembers = () => api.get('/dashboard/expiring');

// Quotes (NEW)
export const quoteOfDay = () => api.get('/quotes/today');
export const listQuotes = () => api.get('/quotes');
export const createQuote = (data) => api.post('/quotes', data);
export const pinQuote = (id, body = {}) => api.post(`/quotes/${id}/pin`, body);
export const unpinQuote = (date) => api.delete(`/quotes/pin${date ? '/' + date : ''}`);
export const listUpcomingPins = () => api.get('/quotes/pins/upcoming');

// Messages (NEW)
export const sendMessage = (data) => api.post('/messages', data);
export const listMessages = (customer_id) => api.get('/messages', { params: { customer_id } });

// Exercises (NEW)
export const logExercise = (data) => api.post('/exercises', data);
export const getExercises = (id) => api.get(`/exercises/${id}`);
export const exerciseSummary = (id) => api.get(`/exercises/${id}/summary`);

// Offers
export const listActiveOffers = () => api.get('/offers/active');
export const listOffers = () => api.get('/offers');
export const createOffer = (data) => api.post('/offers', data);
export const updateOffer = (id, data) => api.put(`/offers/${id}`, data);
export const deactivateOffer = (id) => api.delete(`/offers/${id}`);

// Staff
export const listStaff = (params) => api.get('/staff', { params });
export const createStaff = (data) => api.post('/staff', data);
export const updateStaff = (id, data) => api.put(`/staff/${id}`, data);
export const listTrainers = (branch_id) => api.get('/staff/trainers', { params: { branch_id } });

// Reports
export const revenueReport = (params) => api.get('/reports/revenue', { params });
export const membersGrowth = (params) => api.get('/reports/members-growth', { params });
export const attendanceTrends = (params) => api.get('/reports/attendance-trends', { params });

// Alerts
export const myAlerts = () => api.get('/alerts/my');
export const unreadAlerts = () => api.get('/alerts/unread-count');
export const markAlertRead = (id) => api.put(`/alerts/${id}/read`);
export const dismissAlert = (id) => api.put(`/alerts/${id}/dismiss`);

// Quotes update
export const updateQuote = (id, data) => api.put(`/quotes/${id}`, data);
export const deleteQuote = (id) => api.delete(`/quotes/${id}`);

// Lockers
export const listLockers = (params) => api.get('/lockers', { params });
export const createLocker = (data) => api.post('/lockers', data);
export const updateLocker = (id, data) => api.put(`/lockers/${id}`, data);
export const assignLocker = (id, data) => api.post(`/lockers/${id}/assign`, data);
export const releaseLocker = (id) => api.post(`/lockers/${id}/release`);

// Holidays
export const listHolidays = (params) => api.get('/holidays', { params });
export const upcomingHolidays = () => api.get('/holidays/upcoming');
export const createHoliday = (data) => api.post('/holidays', data);
export const deleteHoliday = (id) => api.delete(`/holidays/${id}`);

// Feedback
export const submitFeedback = (data) => api.post('/feedback', data);
export const listFeedback = (params) => api.get('/feedback', { params });
export const myFeedback = () => api.get('/feedback/my');
export const respondFeedback = (id, data) => api.put(`/feedback/${id}/respond`, data);

// Staff delete
export const deleteStaff = (id) => api.delete(`/staff/${id}`);

// Guest passes
export const listGuestPasses = (params) => api.get('/guest-passes', { params });
export const sellGuestPass = (data) => api.post('/guest-passes', data);
export const convertGuestPass = (id) => api.post(`/guest-passes/${id}/convert`);

// Equipment
export const listEquipment = (params) => api.get('/equipment', { params });
export const createEquipment = (data) => api.post('/equipment', data);
export const updateEquipment = (id, data) => api.put(`/equipment/${id}`, data);
export const logMaintenance = (id, data) => api.post(`/equipment/${id}/maintenance`, data);
export const maintenanceHistory = (id) => api.get(`/equipment/${id}/maintenance`);

// Announcements
export const listActiveAnnouncements = () => api.get('/announcements/active');
export const listAllAnnouncements = () => api.get('/announcements');
export const createAnnouncement = (data) => api.post('/announcements', data);
export const deleteAnnouncement = (id) => api.delete(`/announcements/${id}`);

// Role dashboards
export const trainerDashboard = () => api.get('/role-dashboards/trainer');
export const managerDashboard = (params) => api.get('/role-dashboards/manager', { params });

// Staff attendance
export const staffCheckIn = () => api.post('/staff-attendance/checkin');
export const staffCheckOut = () => api.post('/staff-attendance/checkout');
export const staffAttendanceList = (params) => api.get('/staff-attendance', { params });

export default api;
