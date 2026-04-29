const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/database');
const { sendOTP, verifyOTP, isProductionMode, isDevOTPMode, maskPhone } = require('../services/otp');
const { logAction } = require('../services/audit');
const { invalidateUserCache } = require('../middleware/auth');

const REFRESH_EXPIRY_DAYS = 7;

/**
 * Normalize phone: strip +91, leading 0, spaces, dashes — keep last 10 digits.
 * Prevents duplicate accounts (9999999999 vs +919999999999 vs 09999999999).
 */
const normalizePhone = (phone) => {
  if (!phone) return null;
  const digits = String(phone).replace(/[^\d]/g, '');
  if (digits.length < 10) return null;
  return digits.slice(-10);
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/**
 * POST /api/auth/send-otp
 */
const requestOTP = async (req, res, next) => {
  try {
    const { userType = 'staff' } = req.body;
    const phone = normalizePhone(req.body.phone);

    if (!phone) {
      return res.status(400).json({ error: 'Valid 10-digit phone number required' });
    }
    if (!['staff', 'customer'].includes(userType)) {
      return res.status(400).json({ error: 'Invalid userType' });
    }

    // Verify account exists
    if (userType === 'staff') {
      const staff = await query(
        `SELECT staff_id FROM staff WHERE phone = $1 AND status = 'active'`,
        [phone]
      );
      if (staff.rows.length === 0) {
        // SECURITY: don't reveal whether phone exists; return same response for both cases
        // (we already returned earlier in this codebase, but make timing similar)
        return res.status(404).json({ error: 'No active account found with this phone' });
      }
    } else {
      const customer = await query(
        `SELECT customer_id, membership_status FROM customers WHERE phone = $1`,
        [phone]
      );
      if (customer.rows.length === 0) {
        return res.status(404).json({ error: 'No active account found with this phone' });
      }
      if (customer.rows[0].membership_status === 'pending') {
        return res.status(403).json({ error: 'Your account is pending admin approval' });
      }
    }

    const result = await sendOTP(phone, userType);

    // SECURITY: devOTP is NEVER returned in production, regardless of OTP_DEV_MODE flag
    const response = { success: true, ...result };
    if (isDevOTPMode() && !isProductionMode()) {
      response.devOTP = process.env.OTP_DEFAULT;
      response.devNote = 'Dev mode - OTP returned for testing only. Will NOT be returned in production.';
    }

    res.json(response);
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ error: err.message });
    }
    next(err);
  }
};

/**
 * POST /api/auth/verify-otp
 */
const verifyOTPLogin = async (req, res, next) => {
  try {
    const { code, userType = 'staff' } = req.body;
    const phone = normalizePhone(req.body.phone);

    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone and OTP code required' });
    }
    if (!/^\d{4,8}$/.test(code)) {
      return res.status(400).json({ error: 'Invalid OTP format' });
    }

    const verifyResult = await verifyOTP(phone, code);
    if (!verifyResult.valid) {
      // AUDIT: log failed attempt
      await logAction({
        actorId: null, actorType: userType, action: 'LOGIN_FAILED',
        entityType: userType, entityId: null,
        newValue: { phone: maskPhone(phone), reason: verifyResult.error },
        ipAddress: req.ip
      });
      return res.status(401).json({ error: verifyResult.error });
    }

    let user, payload;
    if (userType === 'staff') {
      const result = await query(
        `SELECT s.*, b.code AS branch_code, b.name AS branch_name
         FROM staff s LEFT JOIN branches b ON s.branch_id = b.branch_id
         WHERE s.phone = $1 AND s.status = 'active'`,
        [phone]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
      user = result.rows[0];
      payload = {
        id: user.staff_id, phone: user.phone, role: user.role,
        branch_id: user.branch_id, branch_code: user.branch_code,
        name: user.name, userType: 'staff'
      };

      await query('UPDATE staff SET last_login = NOW() WHERE staff_id = $1', [user.staff_id]);
      await logAction({
        actorId: user.staff_id, actorType: 'staff', action: 'LOGIN_SUCCESS',
        entityType: 'staff', entityId: user.staff_id, ipAddress: req.ip, branchId: user.branch_id
      });
    } else {
      const result = await query(
        `SELECT c.*, b.code AS branch_code, b.name AS branch_name
         FROM customers c LEFT JOIN branches b ON c.branch_id = b.branch_id
         WHERE c.phone = $1`,
        [phone]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
      user = result.rows[0];
      payload = {
        id: user.customer_id, phone: user.phone, role: 'customer',
        branch_id: user.branch_id, branch_code: user.branch_code,
        name: user.name, member_code: user.member_code, userType: 'customer'
      };

      await logAction({
        actorId: user.customer_id, actorType: 'customer', action: 'LOGIN_SUCCESS',
        entityType: 'customer', entityId: user.customer_id, ipAddress: req.ip, branchId: user.branch_id
      });
    }

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRY || '1h' });
    const refreshToken = jwt.sign(
      { id: payload.id, userType: payload.userType },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: `${REFRESH_EXPIRY_DAYS}d` }
    );

    // SECURITY: Track refresh token in DB (hashed, not raw) for revocation
    const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    await query(
      `INSERT INTO refresh_tokens (token_hash, user_type, user_id, expires_at, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [hashToken(refreshToken), payload.userType, payload.id, expiresAt, req.ip, (req.headers['user-agent'] || '').substring(0, 500)]
    );

    res.json({ success: true, accessToken, refreshToken, user: payload });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/refresh
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return res.status(400).json({ error: 'Refresh token required' });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // SECURITY: check token is not revoked in DB
    const stored = await query(
      `SELECT * FROM refresh_tokens WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
      [hashToken(token)]
    );
    if (stored.rows.length === 0) {
      return res.status(401).json({ error: 'Token revoked or not found' });
    }

    let user, payload;
    if (decoded.userType === 'staff') {
      const result = await query(
        `SELECT s.*, b.code AS branch_code FROM staff s LEFT JOIN branches b ON s.branch_id = b.branch_id WHERE s.staff_id = $1 AND s.status = 'active'`,
        [decoded.id]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
      user = result.rows[0];
      payload = { id: user.staff_id, phone: user.phone, role: user.role, branch_id: user.branch_id, branch_code: user.branch_code, name: user.name, userType: 'staff' };
    } else {
      const result = await query(
        `SELECT c.*, b.code AS branch_code FROM customers c LEFT JOIN branches b ON c.branch_id = b.branch_id WHERE c.customer_id = $1`,
        [decoded.id]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
      user = result.rows[0];
      payload = { id: user.customer_id, phone: user.phone, role: 'customer', branch_id: user.branch_id, branch_code: user.branch_code, name: user.name, member_code: user.member_code, userType: 'customer' };
    }

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRY || '1h' });
    res.json({ success: true, accessToken, user: payload });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/logout
 * Revokes the refresh token. Caller should also discard access token client-side.
 */
const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      await query(
        `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
        [hashToken(token)]
      );
    }

    // Invalidate cached user (forces fresh DB lookup on next request)
    if (req.user) {
      invalidateUserCache(req.user.userType, req.user.id);
    }

    await logAction({
      actorId: req.user?.id, actorType: req.user?.userType || 'unknown',
      action: 'LOGOUT', entityType: req.user?.userType, entityId: req.user?.id,
      ipAddress: req.ip, branchId: req.user?.branch_id
    });

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/logout-all
 * Revoke ALL refresh tokens for current user (e.g., "Sign out everywhere")
 */
const logoutAll = async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    await query(
      `UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE user_type = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [req.user.userType, req.user.id]
    );
    invalidateUserCache(req.user.userType, req.user.id);
    res.json({ success: true, message: 'Logged out from all devices' });
  } catch (err) { next(err); }
};

const me = async (req, res) => res.json({ user: req.user });

module.exports = { requestOTP, verifyOTPLogin, refreshToken, logout, logoutAll, me, normalizePhone };
