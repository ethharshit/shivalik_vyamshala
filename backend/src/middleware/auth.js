const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

// Cache user verification for 60 seconds to avoid hammering DB on every request
const userCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

const getCachedUser = (key) => {
  const entry = userCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    userCache.delete(key);
    return null;
  }
  return entry.user;
};

const setCachedUser = (key, user) => {
  // Bound cache size
  if (userCache.size > 1000) {
    const oldest = userCache.keys().next().value;
    userCache.delete(oldest);
  }
  userCache.set(key, { user, cachedAt: Date.now() });
};

/**
 * Verifies JWT AND re-verifies the user is still active in DB.
 * Cached for 60s to balance security and performance.
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization token missing' });
  }

  const token = authHeader.substring(7);

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Re-verify against DB (cached). Tokens of demoted/deactivated users will fail here.
  const cacheKey = `${decoded.userType}:${decoded.id}`;
  let user = getCachedUser(cacheKey);

  if (!user) {
    try {
      let result;
      if (decoded.userType === 'staff') {
        result = await query(
          `SELECT staff_id AS id, role, branch_id, status, name, phone FROM staff WHERE staff_id = $1`,
          [decoded.id]
        );
      } else {
        result = await query(
          `SELECT customer_id AS id, branch_id, membership_status AS status, name, phone, member_code FROM customers WHERE customer_id = $1`,
          [decoded.id]
        );
      }

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Account not found' });
      }
      user = result.rows[0];

      // Reject inactive accounts
      if (decoded.userType === 'staff' && user.status !== 'active') {
        return res.status(401).json({ error: 'Account deactivated' });
      }
      if (decoded.userType === 'customer' && user.status === 'pending') {
        return res.status(401).json({ error: 'Account pending approval' });
      }

      // CRITICAL: If role changed since token issued, reject
      if (decoded.userType === 'staff' && decoded.role !== user.role) {
        userCache.delete(cacheKey);
        return res.status(401).json({ error: 'Role changed, please re-login', code: 'ROLE_CHANGED' });
      }

      setCachedUser(cacheKey, user);
    } catch (err) {
      console.error('Auth verification DB error:', err);
      return res.status(500).json({ error: 'Auth verification failed' });
    }
  }

  // Build req.user from DB-verified data (NOT from JWT alone)
  req.user = {
    id: user.id,
    role: decoded.userType === 'customer' ? 'customer' : user.role,
    branch_id: user.branch_id,
    branch_code: decoded.branch_code,
    name: user.name,
    phone: user.phone,
    member_code: user.member_code,
    userType: decoded.userType
  };

  next();
};

/**
 * Restricts route to specific roles
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Your role does not have permission for this action`
      });
    }
    next();
  };
};

const enforceBranch = (req, res, next) => {
  if (req.user.role === 'admin') return next();
  req.branchFilter = req.user.branch_id;
  next();
};

// Used by /auth endpoints to invalidate cached user
const invalidateUserCache = (userType, id) => {
  userCache.delete(`${userType}:${id}`);
};

module.exports = { authenticate, authorize, enforceBranch, invalidateUserCache };
