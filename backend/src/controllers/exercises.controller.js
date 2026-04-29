const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * POST /api/exercises
 * Trainer logs an exercise session for a member
 */
const logExercise = async (req, res, next) => {
  try {
    const {
      customer_id, exercise_name, sets, reps, weight_kg,
      duration_mins, session_notes, log_date
    } = req.body;

    if (!customer_id || !exercise_name) {
      return res.status(400).json({ error: 'customer_id and exercise_name required' });
    }

    const cust = await query(
      'SELECT branch_id, assigned_trainer_id FROM customers WHERE customer_id = $1',
      [customer_id]
    );
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });

    if (req.user.role === 'trainer' && cust.rows[0].assigned_trainer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only log for assigned members' });
    }

    const result = await query(
      `INSERT INTO exercise_logs
        (customer_id, trainer_id, branch_id, exercise_name, sets, reps, weight_kg, duration_mins, session_notes, log_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, CURRENT_DATE)) RETURNING *`,
      [customer_id, req.user.id, cust.rows[0].branch_id, exercise_name, sets, reps, weight_kg, duration_mins, session_notes, log_date]
    );

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'LOG_EXERCISE',
      entityType: 'exercise_log', entityId: result.rows[0].log_id,
      ipAddress: req.ip
    });

    res.status(201).json({ log: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * GET /api/exercises/:customer_id
 */
const getExercises = async (req, res, next) => {
  try {
    const { customer_id } = req.params;
    const { from, to, limit = 50 } = req.query;

    if (req.user.role === 'customer' && req.user.id !== parseInt(customer_id)) {
      return res.status(403).json({ error: 'Cannot access other members\' logs' });
    }

    let sql = `SELECT e.*, s.name AS trainer_name FROM exercise_logs e
               LEFT JOIN staff s ON e.trainer_id = s.staff_id
               WHERE e.customer_id = $1`;
    const params = [customer_id];
    let idx = 2;
    if (from) { sql += ` AND e.log_date >= $${idx++}`; params.push(from); }
    if (to) { sql += ` AND e.log_date <= $${idx++}`; params.push(to); }
    sql += ` ORDER BY e.log_date DESC, e.created_at DESC LIMIT $${idx}`;
    params.push(limit);

    const result = await query(sql, params);
    res.json({ exercises: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/exercises/:customer_id/summary
 * Returns last week's volume + most-done exercises
 */
const exerciseSummary = async (req, res, next) => {
  try {
    const { customer_id } = req.params;

    const totalSessions = await query(
      `SELECT COUNT(DISTINCT log_date) AS sessions FROM exercise_logs WHERE customer_id = $1`,
      [customer_id]
    );

    const weekSessions = await query(
      `SELECT COUNT(DISTINCT log_date) AS sessions FROM exercise_logs
       WHERE customer_id = $1 AND log_date >= CURRENT_DATE - INTERVAL '7 days'`,
      [customer_id]
    );

    const topExercises = await query(
      `SELECT exercise_name, COUNT(*) AS times,
              SUM(sets * reps) AS total_reps,
              SUM(weight_kg * sets * reps) AS total_volume
       FROM exercise_logs WHERE customer_id = $1
       GROUP BY exercise_name ORDER BY times DESC LIMIT 5`,
      [customer_id]
    );

    res.json({
      total_sessions: parseInt(totalSessions.rows[0].sessions),
      this_week_sessions: parseInt(weekSessions.rows[0].sessions),
      top_exercises: topExercises.rows
    });
  } catch (err) { next(err); }
};

module.exports = { logExercise, getExercises, exerciseSummary };
