/**
 * Calculate BMI from weight (kg) and height (cm)
 */
const calculateBMI = (weight, heightCm) => {
  if (!weight || !heightCm) return 0;
  const heightM = heightCm / 100;
  const bmi = weight / (heightM * heightM);
  return Math.round(bmi * 100) / 100;
};

/**
 * Get BMI category
 */
const getBMICategory = (bmi) => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

/**
 * Generate member code: SVG-{BRANCH_CODE}-{NUMBER}
 */
const generateMemberCode = (branchCode, sequenceNumber) => {
  const padded = String(sequenceNumber).padStart(3, '0');
  return `SVG-${branchCode}-${padded}`;
};

/**
 * Generate receipt number
 */
const generateReceiptNumber = () => {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `SVG-${yyyy}${mm}${dd}-${random}`;
};

/**
 * Add days to a date
 */
const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

/**
 * Format date as YYYY-MM-DD for PostgreSQL
 */
const formatDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

/**
 * Generate a 6-digit OTP
 */
const generateOTP = () => {
  return String(Math.floor(100000 + Math.random() * 900000));
};

/**
 * Streak helpers — Sunday is gym off-day.
 * Streak does NOT break on Sunday; it continues from Saturday → Monday.
 */
const isSunday = (date) => new Date(date).getDay() === 0;

/**
 * Returns the earliest previous date that still allows streak continuation.
 * For Monday → Saturday (skip Sunday).
 * For any other day → yesterday.
 */
const getEarliestValidPreviousDay = (today) => {
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  const dow = t.getDay(); // 0 = Sunday
  const prev = new Date(t);
  if (dow === 1) {
    // Monday — Saturday is OK (skip Sunday)
    prev.setDate(prev.getDate() - 2);
  } else {
    // Any other day — yesterday only
    prev.setDate(prev.getDate() - 1);
  }
  return prev;
};

/**
 * Compute the new streak value after a check-in today.
 *  - Sunday check-in: streak stays the same (rest day)
 *  - Monday check-in after Saturday: streak continues
 *  - Any other gap: streak resets to 1
 *  - Same-day re-check-in: no change
 *  - First-ever check-in: streak = 1 (or 0 if Sunday)
 */
const computeNewStreak = ({ lastCheckinDate, currentStreak, today }) => {
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  const todayDow = t.getDay();

  // First ever check-in
  if (!lastCheckinDate) {
    return todayDow === 0 ? 0 : 1;
  }

  const last = new Date(lastCheckinDate);
  last.setHours(0, 0, 0, 0);

  // Same day — no change
  if (last.getTime() === t.getTime()) return currentStreak;

  // Today is Sunday — rest day, don't touch streak
  if (todayDow === 0) return currentStreak;

  const earliestValid = getEarliestValidPreviousDay(t);
  earliestValid.setHours(0, 0, 0, 0);

  if (last.getTime() >= earliestValid.getTime()) {
    return currentStreak + 1;
  }
  return 1; // reset
};

module.exports = {
  calculateBMI,
  getBMICategory,
  generateMemberCode,
  generateReceiptNumber,
  addDays,
  formatDate,
  generateOTP,
  isSunday,
  getEarliestValidPreviousDay,
  computeNewStreak
};
