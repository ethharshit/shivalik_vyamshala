/**
 * ============================================================
 * Shivalik Vyamshala — Gym Management System
 * Backend API Server
 *
 * Built with ❤️ for Shivalik Vyamshala
 * by Harshit Gupta (https://github.com/ethharshit)
 *
 * स्वस्थ रहो, मजबूत रहो
 * ============================================================
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const routes = require('./routes');
const { errorHandler, notFound } = require('./middleware/error');

const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.NODE_ENV === 'production';

// =====================================================
// PRODUCTION SAFETY CHECKS
// Refuse to start if dangerous defaults are present in production
// =====================================================
if (isProd) {
  const errors = [];

  if (process.env.OTP_DEV_MODE === 'true') {
    errors.push('OTP_DEV_MODE must be false in production');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production');
  }
  if (!process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET.length < 32) {
    errors.push('JWT_REFRESH_SECRET must be at least 32 characters in production');
  }
  if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
    errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be different');
  }
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.includes('replace_me')) {
    errors.push('JWT_SECRET still contains placeholder text — use openssl rand -base64 48');
  }
  if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.includes('replace_me')) {
    errors.push('JWT_REFRESH_SECRET still contains placeholder text');
  }
  if (!process.env.DB_PASSWORD || process.env.DB_PASSWORD.length < 12) {
    errors.push('DB_PASSWORD must be at least 12 characters in production');
  }
  if (process.env.DB_PASSWORD && /change|password|admin|svg/i.test(process.env.DB_PASSWORD) && process.env.DB_PASSWORD.length < 24) {
    errors.push('DB_PASSWORD looks like a default value');
  }
  if (!process.env.CORS_ORIGIN || process.env.CORS_ORIGIN === '*') {
    errors.push('CORS_ORIGIN must be set to a specific domain in production (no wildcards)');
  }

  if (errors.length > 0) {
    console.error('\n❌ FATAL: Production security checks failed:');
    errors.forEach(e => console.error(`   • ${e}`));
    console.error('\nFix these issues and restart. Refer to docs/SECURITY_AUDIT.md\n');
    process.exit(1);
  }
}

// =====================================================
// TRUST PROXY (for accurate req.ip behind nginx/load-balancer)
// =====================================================
if (isProd) {
  app.set('trust proxy', 1);
}

// =====================================================
// SECURITY HEADERS
// =====================================================
app.use(helmet({
  contentSecurityPolicy: isProd ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
    },
  } : false,
  hsts: isProd ? {
    maxAge: 63072000, // 2 years
    includeSubDomains: true,
    preload: true,
  } : false,
  frameguard: { action: 'deny' },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'same-origin' },
}));

// =====================================================
// CORS — strict in production
// =====================================================
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
  : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (isProd) {
      return callback(new Error(`CORS: ${origin} not allowed`));
    }
    // Dev: allow any localhost
    if (/^http:\/\/(localhost|127\.0\.0\.1):/.test(origin)) return callback(null, true);
    return callback(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
}));

// =====================================================
// BODY PARSING — bounded
// =====================================================
app.use(express.json({ limit: '2mb' }));  // reduced from 10mb (only file uploads need bigger)
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// =====================================================
// REQUEST LOGGING
// =====================================================
app.use(morgan(isProd ? 'combined' : 'dev'));

// =====================================================
// RATE LIMITING
// Production: generous enough for shared NAT (gym front desk, multi-user IPs)
// but still blocks brute-force attacks. Tune via env vars if needed.
// =====================================================
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_GENERAL) || (isProd ? 2000 : 100000),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, slow down' },
});
app.use('/api', generalLimiter);

// Stricter on auth endpoints — these are the brute-force surface
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_AUTH) || (isProd ? 30 : 100000),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many auth attempts, try again in 15 minutes' },
});
app.use('/api/auth/send-otp', authLimiter);
app.use('/api/auth/verify-otp', authLimiter);

// =====================================================
// HEALTH CHECK (no rate limit, no auth)
// =====================================================
app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV || 'development' }));

// =====================================================
// API ROUTES
// =====================================================
app.use('/api', routes);

// 404 + error handlers
app.use(notFound);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║  🏋️  Shivalik Vyamshala API                       ║
║  Port: ${PORT}                                       ║
║  Mode: ${(process.env.NODE_ENV || 'development').padEnd(43, ' ')}║
║  Health: http://localhost:${PORT}/health             ║
╚═══════════════════════════════════════════════════╝
${isProd ? '' : '⚠️  DEVELOPMENT MODE — do NOT expose to internet'}
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});

module.exports = app;
