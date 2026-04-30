const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');

// Controllers
const authCtrl = require('../controllers/auth.controller');
const branchCtrl = require('../controllers/branches.controller');
const memberCtrl = require('../controllers/members.controller');
const pricingCtrl = require('../controllers/pricing.controller');
const paymentCtrl = require('../controllers/payments.controller');
const bmiCtrl = require('../controllers/bmi.controller');
const dietCtrl = require('../controllers/diet.controller');
const attCtrl = require('../controllers/attendance.controller');
const dashCtrl = require('../controllers/dashboard.controller');
const quotesCtrl = require('../controllers/quotes.controller');
const messagesCtrl = require('../controllers/messages.controller');
const exercisesCtrl = require('../controllers/exercises.controller');
const offersCtrl = require('../controllers/offers.controller');
const staffCtrl = require('../controllers/staff.controller');
const reportsCtrl = require('../controllers/reports.controller');
const alertsCtrl = require('../controllers/alerts.controller');
const lockersCtrl = require('../controllers/lockers.controller');
const holidaysCtrl = require('../controllers/holidays.controller');
const feedbackCtrl = require('../controllers/feedback.controller');
const guestPassesCtrl = require('../controllers/guestpasses.controller');
const equipmentCtrl = require('../controllers/equipment.controller');
const announcementsCtrl = require('../controllers/announcements.controller');
const roleDashCtrl = require('../controllers/role_dashboards.controller');

// ============ AUTH ============
router.post('/auth/send-otp', authCtrl.requestOTP);
router.post('/auth/verify-otp', authCtrl.verifyOTPLogin);
router.post('/auth/refresh', authCtrl.refreshToken);
router.post('/auth/logout', authCtrl.logout);
router.post('/auth/logout-all', authenticate, authCtrl.logoutAll);
router.get('/auth/me', authenticate, authCtrl.me);

// ============ BRANCHES ============
router.get('/branches', authenticate, branchCtrl.listBranches);
router.get('/branches/:id', authenticate, branchCtrl.getBranch);
router.post('/branches', authenticate, authorize('admin'), branchCtrl.createBranch);
router.put('/branches/:id', authenticate, authorize('admin'), branchCtrl.updateBranch);

// ============ MEMBERS ============
router.get('/members', authenticate, authorize('admin', 'manager', 'receptionist', 'trainer'), memberCtrl.listMembers);
router.get('/members/pending', authenticate, authorize('admin'), memberCtrl.listPendingMembers);
router.get('/members/:id', authenticate, memberCtrl.getMember);
router.post('/members', authenticate, authorize('admin', 'receptionist'), memberCtrl.createMember);
router.put('/members/:id', authenticate, authorize('admin', 'manager', 'receptionist'), memberCtrl.updateMember);
router.post('/members/:id/approve', authenticate, authorize('admin'), memberCtrl.approveMember);

// ============ PRICING ============
router.get('/pricing', authenticate, pricingCtrl.listPlans);
router.post('/pricing', authenticate, authorize('admin'), pricingCtrl.createPlan);
router.put('/pricing/:id', authenticate, authorize('admin'), pricingCtrl.updatePlan);
router.get('/pricing/:id/history', authenticate, authorize('admin'), pricingCtrl.priceHistory);

// ============ PAYMENTS ============
router.get('/payments', authenticate, paymentCtrl.listPayments);
router.get('/payments/today', authenticate, authorize('admin', 'manager', 'receptionist'), paymentCtrl.todayCollection);
router.get('/payments/:id', authenticate, paymentCtrl.getPayment);
router.post('/payments', authenticate, authorize('admin', 'receptionist'), paymentCtrl.recordPayment);

// ============ BMI ============
router.post('/bmi', authenticate, authorize('admin', 'trainer'), bmiCtrl.addBMI);
router.get('/bmi/:customer_id', authenticate, bmiCtrl.getBMIHistory);

// ============ DIET ============
router.post('/diet', authenticate, authorize('admin', 'trainer'), dietCtrl.upsertDietChart);
router.get('/diet/:customer_id', authenticate, dietCtrl.getDietChart);

// ============ ATTENDANCE / STREAKS ============
router.post('/attendance/checkin', authenticate, attCtrl.checkIn);
router.post('/attendance/use-freeze', authenticate, attCtrl.useFreeze);
router.get('/attendance/:customer_id', authenticate, attCtrl.getAttendance);
router.get('/streaks/:customer_id', authenticate, attCtrl.getStreak);
router.get('/streaks/:customer_id/calendar', authenticate, attCtrl.getCalendar);
router.get('/streaks/:customer_id/stats', authenticate, attCtrl.getStats);
router.get('/leaderboard', authenticate, attCtrl.leaderboard);

// ============ DASHBOARD ============
router.get('/dashboard/stats', authenticate, authorize('admin', 'manager', 'receptionist', 'trainer'), dashCtrl.dashboardStats);
router.get('/dashboard/expiring', authenticate, authorize('admin', 'manager', 'receptionist'), dashCtrl.expiringMembers);

// ============ QUOTES ============
router.get('/quotes/today', authenticate, quotesCtrl.quoteOfDay);
router.get('/quotes/pins/upcoming', authenticate, authorize('admin'), quotesCtrl.listUpcomingPins);
router.get('/quotes', authenticate, authorize('admin'), quotesCtrl.listQuotes);
router.post('/quotes', authenticate, authorize('admin'), quotesCtrl.createQuote);
router.post('/quotes/:id/pin', authenticate, authorize('admin'), quotesCtrl.pinQuote);
router.delete('/quotes/pin/:date?', authenticate, authorize('admin'), quotesCtrl.unpinQuote);

// ============ MESSAGES (Motivation) ============
router.post('/messages', authenticate, authorize('admin', 'manager', 'trainer'), messagesCtrl.sendMessage);
router.get('/messages', authenticate, messagesCtrl.listMessages);
router.put('/messages/:id/read', authenticate, messagesCtrl.markRead);
router.get('/messages/unread/count', authenticate, messagesCtrl.unreadCount);

// ============ EXERCISES ============
router.post('/exercises', authenticate, authorize('admin', 'trainer'), exercisesCtrl.logExercise);
router.get('/exercises/:customer_id', authenticate, exercisesCtrl.getExercises);
router.get('/exercises/:customer_id/summary', authenticate, exercisesCtrl.exerciseSummary);

// ============ OFFERS ============
router.get('/offers/active', authenticate, offersCtrl.listActiveOffers);
router.get('/offers', authenticate, authorize('admin', 'manager', 'receptionist'), offersCtrl.listOffers);
router.post('/offers', authenticate, authorize('admin'), offersCtrl.createOffer);
router.put('/offers/:id', authenticate, authorize('admin'), offersCtrl.updateOffer);
router.delete('/offers/:id', authenticate, authorize('admin'), offersCtrl.deactivateOffer);

// ============ STAFF MANAGEMENT (admin only) ============
router.get('/staff', authenticate, authorize('admin', 'manager'), staffCtrl.listStaff);
router.get('/staff/trainers', authenticate, staffCtrl.listTrainers);
router.post('/staff', authenticate, authorize('admin'), staffCtrl.createStaff);
router.put('/staff/:id', authenticate, authorize('admin'), staffCtrl.updateStaff);

// ============ REPORTS ============
router.get('/reports/revenue', authenticate, authorize('admin', 'manager'), reportsCtrl.revenueReport);
router.get('/reports/members-growth', authenticate, authorize('admin', 'manager'), reportsCtrl.membersGrowth);
router.get('/reports/attendance-trends', authenticate, authorize('admin', 'manager'), reportsCtrl.attendanceTrends);

// ============ ALERTS / NOTIFICATIONS ============
router.get('/alerts/my', authenticate, alertsCtrl.myAlerts);
router.get('/alerts/unread-count', authenticate, alertsCtrl.unreadCount);
router.put('/alerts/:id/read', authenticate, alertsCtrl.markRead);
router.put('/alerts/:id/dismiss', authenticate, alertsCtrl.dismiss);
router.post('/alerts/renewal-request', authenticate, alertsCtrl.requestRenewal);

// ============ QUOTES (admin updates) ============
router.put('/quotes/:id', authenticate, authorize('admin'), quotesCtrl.updateQuote || ((req,res) => res.status(501).json({error: 'Not implemented'})));
router.delete('/quotes/:id', authenticate, authorize('admin'), quotesCtrl.deleteQuote);

// ============ STAFF DELETE ============
router.delete('/staff/:id', authenticate, authorize('admin'), staffCtrl.deleteStaff || ((req,res) => res.status(501).json({error: 'Not implemented'})));

// ============ LOCKERS ============
router.get('/lockers', authenticate, authorize('admin', 'manager', 'receptionist'), lockersCtrl.listLockers);
router.post('/lockers', authenticate, authorize('admin'), lockersCtrl.createLocker);
router.put('/lockers/:id', authenticate, authorize('admin', 'manager'), lockersCtrl.updateLocker);
router.post('/lockers/:id/assign', authenticate, authorize('admin', 'manager', 'receptionist'), lockersCtrl.assignLocker);
router.post('/lockers/:id/release', authenticate, authorize('admin', 'manager', 'receptionist'), lockersCtrl.releaseLocker);

// ============ HOLIDAYS / CLOSURES ============
router.get('/holidays', authenticate, holidaysCtrl.listHolidays);
router.get('/holidays/upcoming', authenticate, holidaysCtrl.upcomingHolidays);
router.post('/holidays', authenticate, authorize('admin'), holidaysCtrl.createHoliday);
router.delete('/holidays/:id', authenticate, authorize('admin'), holidaysCtrl.deleteHoliday);

// ============ FEEDBACK ============
router.post('/feedback', authenticate, feedbackCtrl.submitFeedback);
router.get('/feedback', authenticate, authorize('admin', 'manager'), feedbackCtrl.listFeedback);
router.get('/feedback/my', authenticate, feedbackCtrl.myFeedback);
router.put('/feedback/:id/respond', authenticate, authorize('admin', 'manager'), feedbackCtrl.respondToFeedback);

// ============ GUEST PASSES (Receptionist) ============
router.get('/guest-passes', authenticate, authorize('admin', 'manager', 'receptionist'), guestPassesCtrl.listGuestPasses);
router.post('/guest-passes', authenticate, authorize('admin', 'receptionist'), guestPassesCtrl.sellGuestPass);
router.post('/guest-passes/:id/convert', authenticate, authorize('admin', 'receptionist'), guestPassesCtrl.convertGuestPass);

// ============ EQUIPMENT (Manager) ============
router.get('/equipment', authenticate, authorize('admin', 'manager', 'trainer'), equipmentCtrl.listEquipment);
router.post('/equipment', authenticate, authorize('admin', 'manager'), equipmentCtrl.createEquipment);
router.put('/equipment/:id', authenticate, authorize('admin', 'manager'), equipmentCtrl.updateEquipment);
router.post('/equipment/:id/maintenance', authenticate, authorize('admin', 'manager'), equipmentCtrl.logMaintenance);
router.get('/equipment/:id/maintenance', authenticate, authorize('admin', 'manager'), equipmentCtrl.maintenanceHistory);

// ============ ANNOUNCEMENTS (Manager + Admin) ============
router.get('/announcements/active', authenticate, announcementsCtrl.listActive);
router.get('/announcements', authenticate, authorize('admin', 'manager'), announcementsCtrl.listAll);
router.post('/announcements', authenticate, authorize('admin', 'manager'), announcementsCtrl.createAnnouncement);
router.delete('/announcements/:id', authenticate, authorize('admin', 'manager'), announcementsCtrl.deleteAnnouncement);

// ============ ROLE-SPECIFIC DASHBOARDS ============
router.get('/role-dashboards/trainer', authenticate, authorize('admin', 'trainer'), roleDashCtrl.trainerDashboard);
router.get('/role-dashboards/manager', authenticate, authorize('admin', 'manager'), roleDashCtrl.managerDashboard);

// ============ STAFF ATTENDANCE (Clock in/out) ============
router.post('/staff-attendance/checkin', authenticate, authorize('manager', 'receptionist', 'trainer'), roleDashCtrl.staffCheckIn);
router.post('/staff-attendance/checkout', authenticate, authorize('manager', 'receptionist', 'trainer'), roleDashCtrl.staffCheckOut);
router.get('/staff-attendance', authenticate, authorize('admin', 'manager'), roleDashCtrl.staffAttendanceList);

module.exports = router;
