const isProd = () => process.env.NODE_ENV === 'production';

const errorHandler = (err, req, res, next) => {
  // Always log internally
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.path} →`, err.message, err.stack ? '\n' + err.stack : '');

  // Joi validation errors → safe to expose
  if (err.isJoi) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.details.map(d => d.message)
    });
  }

  // PostgreSQL errors — sanitize in production
  if (err.code === '23505') {
    return res.status(409).json({
      error: 'Duplicate entry',
      // Expose detail only in dev (helps debugging); hide in prod (could leak schema)
      ...(isProd() ? {} : { detail: err.detail })
    });
  }
  if (err.code === '23503') {
    return res.status(400).json({
      error: 'Referenced record not found',
      ...(isProd() ? {} : { detail: err.detail })
    });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input format' });
  }

  // Custom errors with explicit status
  if (err.status && err.status < 500) {
    return res.status(err.status).json({
      error: err.message || 'Bad request'
    });
  }

  // ===== INTERNAL SERVER ERROR =====
  // SECURITY: never expose internal error message in production
  res.status(err.status || 500).json({
    error: isProd() ? 'Internal server error' : (err.message || 'Internal server error'),
    ...(isProd() ? {} : { stack: err.stack })
  });
};

const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
};

module.exports = { errorHandler, notFound };
