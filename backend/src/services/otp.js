const { query } = require('../config/database');
const { generateOTP } = require('../utils/helpers');

const OTP_VALIDITY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 3;
const MAX_OTP_REQUESTS_PER_PHONE_PER_HOUR = 5;

/**
 * SECURITY: OTP_DEV_MODE is forbidden in production.
 * If NODE_ENV=production and OTP_DEV_MODE=true, the server refuses to start.
 * This is enforced at server.js boot.
 */
const isProductionMode = () => process.env.NODE_ENV === 'production';
const isDevOTPMode = () => !isProductionMode() && process.env.OTP_DEV_MODE === 'true';

/**
 * Mask phone for logging: 9999999999 → 9999***999
 */
const maskPhone = (phone) => {
  if (!phone || phone.length < 7) return '***';
  return phone.substring(0, 4) + '***' + phone.substring(phone.length - 3);
};

/**
 * Send OTP — with per-phone rate limit
 */
const sendOTP = async (phone, userType = 'staff') => {
  // ===== PER-PHONE RATE LIMIT =====
  // Independent of IP-based rate limit; protects against SMS bombing.
  const recent = await query(
    `SELECT COUNT(*) FROM otp_codes
     WHERE phone = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
    [phone]
  );
  if (parseInt(recent.rows[0].count) >= MAX_OTP_REQUESTS_PER_PHONE_PER_HOUR) {
    const err = new Error('Too many OTP requests. Try again in an hour.');
    err.status = 429;
    throw err;
  }

  // ===== Generate OTP =====
  let code;
  if (isDevOTPMode()) {
    code = process.env.OTP_DEFAULT || '123456';
  } else {
    code = generateOTP();
  }

  const expiresAt = new Date(Date.now() + OTP_VALIDITY_MINUTES * 60 * 1000);

  await query(
    `INSERT INTO otp_codes (phone, code, user_type, expires_at) VALUES ($1, $2, $3, $4)`,
    [phone, code, userType, expiresAt]
  );

  if (isDevOTPMode()) {
    // Dev only: log OTP. NEVER reaches this path in production due to isDevOTPMode() guard.
    console.log(`\n📱 [DEV] OTP for ${maskPhone(phone)}: ${code} (valid ${OTP_VALIDITY_MINUTES} min)\n`);
  } else {
    // Production: log only that an OTP was sent (no code, masked phone)
    console.log(`OTP dispatched to ${maskPhone(phone)} via SMS gateway`);
    // TODO: Integrate MSG91 / Fast2SMS / Wati here
  }

  return { sent: true, expiresIn: OTP_VALIDITY_MINUTES * 60 };
};

/**
 * Verify OTP
 */
const verifyOTP = async (phone, code) => {
  const result = await query(
    `SELECT * FROM otp_codes
     WHERE phone = $1 AND is_used = FALSE AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );

  if (result.rows.length === 0) {
    return { valid: false, error: 'OTP expired or not found' };
  }

  const otp = result.rows[0];

  if (otp.attempts >= MAX_OTP_ATTEMPTS) {
    return { valid: false, error: 'Too many attempts. Please request a new OTP.' };
  }

  if (otp.code !== code) {
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [otp.id]);
    return { valid: false, error: 'Invalid OTP' };
  }

  await query('UPDATE otp_codes SET is_used = TRUE WHERE id = $1', [otp.id]);
  return { valid: true, userType: otp.user_type };
};

module.exports = { sendOTP, verifyOTP, maskPhone, isDevOTPMode, isProductionMode };
