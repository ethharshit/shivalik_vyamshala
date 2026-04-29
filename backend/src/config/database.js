const { Pool } = require('pg');
require('dotenv').config();

// Pool sized for concurrent dashboard queries (which fan out 7-8 queries per request).
// With max=40 and dashboard at 8 parallel queries, we comfortably handle ~5 concurrent
// dashboard requests without blocking. Other endpoints use 1-2 connections each.
// Each PostgreSQL connection ~10MB so 40 = ~400MB on the DB side (acceptable).
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'shivalik_vyamshala',
  user: process.env.DB_USER || 'svg_user',
  password: process.env.DB_PASSWORD || 'changeme',
  max: parseInt(process.env.DB_POOL_MAX) || 40,
  min: parseInt(process.env.DB_POOL_MIN) || 4,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,    // bumped from 2s → 5s for slow startup scenarios
  statement_timeout: 30000,         // kill any query that runs > 30s
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

let connectedOnce = false;
pool.on('connect', () => {
  if (!connectedOnce) {
    console.log('✅ Database connected');
    connectedOnce = true;
  }
});

const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };
