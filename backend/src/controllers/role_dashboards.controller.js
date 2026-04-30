const { query } = require('../config/database');

const trainerDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Trainer or admin only' });
    }

    const trainerId = parseInt(req.query.trainer_id || req.user.id);
    if (!Number.isInteger(trainerId) || trainerId < 1) {
      return res.status(400).json({ error: 'Invalid trainer_id' });
    }

    const total = await query(
      `SELECT COUNT(*) FROM customers WHERE assigned_trainer_id = $1 AND membership_status = 'active'`,
      [trainerId]
    );

    const atRisk = await query(
      `SELECT c.customer_id, c.name, c.member_code, c.phone, s.current_streak, s.last_checkin_date
       FROM customers c JOIN streaks s ON c.customer_id = s.customer_id
       WHERE c.assigned_trainer_id = $1 AND c.membership_status = 'active'
         AND s.current_streak > 0
         AND s.last_checkin_date < CURRENT_DATE - INTERVAL '1 day'
         AND s.last_checkin_date >= CURRENT_DATE - INTERVAL '3 days'
       ORDER BY s.current_streak DESC LIMIT 10`,
      [trainerId]
    );

    const inactive = await query(
      `SELECT c.customer_id, c.name, c.member_code, c.phone, s.last_checkin_date
       FROM customers c LEFT JOIN streaks s ON c.customer_id = s.customer_id
       WHERE c.assigned_trainer_id = $1 AND c.membership_status = 'active'
         AND (s.last_checkin_date IS NULL OR s.last_checkin_date < CURRENT_DATE - INTERVAL '7 days')
       ORDER BY s.last_checkin_date NULLS FIRST LIMIT 10`,
      [trainerId]
    );

    const topPerformers = await query(
      `SELECT c.customer_id, c.name, c.member_code, s.current_streak, s.longest_streak
       FROM customers c JOIN streaks s ON c.customer_id = s.customer_id
       WHERE c.assigned_trainer_id = $1 AND c.membership_status = 'active'
       ORDER BY s.current_streak DESC LIMIT 5`,
      [trainerId]
    );

    const bmiPending = await query(
      `SELECT c.customer_id, c.name, c.member_code,
              (SELECT MAX(recorded_at) FROM body_metrics WHERE customer_id = c.customer_id) AS last_bmi_date
       FROM customers c
       WHERE c.assigned_trainer_id = $1 AND c.membership_status = 'active'
         AND (
           NOT EXISTS (SELECT 1 FROM body_metrics WHERE customer_id = c.customer_id)
           OR (SELECT MAX(recorded_at) FROM body_metrics WHERE customer_id = c.customer_id) < CURRENT_DATE - INTERVAL '30 days'
         )
       LIMIT 10`,
      [trainerId]
    );

    const todayExercises = await query(
      `SELECT COUNT(*) AS count, COUNT(DISTINCT customer_id) AS unique_members
       FROM exercise_logs WHERE trainer_id = $1 AND log_date = CURRENT_DATE`,
      [trainerId]
    );

    res.json({
      stats: {
        total_members: parseInt(total.rows[0].count),
        at_risk_count: atRisk.rows.length,
        inactive_count: inactive.rows.length,
        bmi_updates_pending: bmiPending.rows.length,
        exercises_today: parseInt(todayExercises.rows[0].count),
        members_trained_today: parseInt(todayExercises.rows[0].unique_members)
      },
      at_risk: atRisk.rows,
      inactive_members: inactive.rows,
      top_performers: topPerformers.rows,
      bmi_pending: bmiPending.rows
    });
  } catch (err) { next(err); }
};

const managerDashboard = async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Manager or admin only' });
    }

    // SECURE: parse and validate branch_id, no interpolation
    let branchId = null;
    if (req.user.role === 'manager') {
      branchId = req.user.branch_id;
    } else if (req.query.branch_id) {
      const parsed = parseInt(req.query.branch_id);
      if (Number.isInteger(parsed) && parsed > 0) branchId = parsed;
    }

    // Helper: returns clause + params using $N placeholders
    const branchFilter = (idx) => {
      if (!branchId) return { sql: '', params: [] };
      return { sql: `AND branch_id = $${idx}`, params: [branchId] };
    };

    // Trainer performance
    let trainerSQL = `SELECT s.staff_id, s.name, s.phone,
      (SELECT COUNT(*) FROM customers WHERE assigned_trainer_id = s.staff_id AND membership_status = 'active') AS members_count,
      (SELECT COUNT(*) FROM exercise_logs WHERE trainer_id = s.staff_id AND log_date >= CURRENT_DATE - INTERVAL '7 days') AS exercises_this_week,
      (SELECT COUNT(*) FROM body_metrics WHERE recorded_by = s.staff_id AND recorded_at >= CURRENT_DATE - INTERVAL '7 days') AS bmi_logs_this_week
      FROM staff s WHERE s.role = 'trainer' AND s.status = 'active'`;
    const trainerParams = [];
    if (branchId) {
      trainerSQL += ` AND s.branch_id = $1`;
      trainerParams.push(branchId);
    }
    trainerSQL += ` ORDER BY members_count DESC`;
    const trainers = await query(trainerSQL, trainerParams);

    // Member stats
    const mbf = branchFilter(1);
    const memberStats = await query(
      `SELECT
         COUNT(*) FILTER (WHERE membership_status = 'active') AS active,
         COUNT(*) FILTER (WHERE membership_status = 'pending') AS pending,
         COUNT(*) FILTER (WHERE membership_status = 'expired') AS expired,
         COUNT(*) FILTER (WHERE membership_status = 'frozen') AS frozen,
         COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') AS new_30d
       FROM customers WHERE 1=1 ${mbf.sql}`,
      mbf.params
    );

    const rbf = branchFilter(1);
    const revenue = await query(
      `SELECT
         COALESCE(SUM(CASE WHEN DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE) THEN final_amount_paid ELSE 0 END), 0) AS this_month,
         COALESCE(SUM(CASE WHEN DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') THEN final_amount_paid ELSE 0 END), 0) AS last_month
       FROM payments WHERE 1=1 ${rbf.sql}`,
      rbf.params
    );

    const ebf = branchFilter(1);
    const equipment = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'working') AS working,
         COUNT(*) FILTER (WHERE status = 'maintenance') AS maintenance,
         COUNT(*) FILTER (WHERE status = 'broken') AS broken
       FROM equipment WHERE 1=1 ${ebf.sql}`,
      ebf.params
    );

    const fbf = branchFilter(1);
    const feedback = await query(
      `SELECT COUNT(*) FROM feedback WHERE status = 'open' ${fbf.sql}`,
      fbf.params
    );

    const cbf = branchFilter(1);
    const checkinTrend = await query(
      `SELECT DATE(check_in) AS date, COUNT(*) AS count
       FROM attendance WHERE check_in >= CURRENT_DATE - INTERVAL '7 days' ${cbf.sql}
       GROUP BY DATE(check_in) ORDER BY date`,
      cbf.params
    );

    res.json({
      trainers: trainers.rows,
      member_stats: memberStats.rows[0],
      revenue: {
        this_month: parseFloat(revenue.rows[0].this_month),
        last_month: parseFloat(revenue.rows[0].last_month),
        change_percent: revenue.rows[0].last_month > 0
          ? Math.round(((revenue.rows[0].this_month - revenue.rows[0].last_month) / revenue.rows[0].last_month) * 100)
          : 0
      },
      equipment: equipment.rows[0],
      open_feedback: parseInt(feedback.rows[0].count),
      checkin_trend: checkinTrend.rows
    });
  } catch (err) { next(err); }
};

const staffCheckIn = async (req, res, next) => {
  try {
    const today = await query(
      `SELECT * FROM staff_attendance WHERE staff_id = $1 AND DATE(check_in) = CURRENT_DATE AND check_out IS NULL`,
      [req.user.id]
    );
    if (today.rows.length > 0) {
      return res.status(400).json({ error: 'Already clocked in', record: today.rows[0] });
    }
    const result = await query(
      `INSERT INTO staff_attendance (staff_id, branch_id) VALUES ($1, $2) RETURNING *`,
      [req.user.id, req.user.branch_id]
    );
    res.status(201).json({ record: result.rows[0], message: 'Clocked in' });
  } catch (err) { next(err); }
};

const staffCheckOut = async (req, res, next) => {
  try {
    const open = await query(
      `SELECT * FROM staff_attendance WHERE staff_id = $1 AND check_out IS NULL ORDER BY check_in DESC LIMIT 1`,
      [req.user.id]
    );
    if (open.rows.length === 0) return res.status(400).json({ error: 'No open check-in found' });

    const checkInTime = new Date(open.rows[0].check_in);
    const now = new Date();
    const hours = ((now - checkInTime) / 3600000).toFixed(2);

    const result = await query(
      `UPDATE staff_attendance SET check_out = NOW(), work_hours = $1 WHERE id = $2 RETURNING *`,
      [hours, open.rows[0].id]
    );
    res.json({ record: result.rows[0], message: `Clocked out — ${hours} hours` });
  } catch (err) { next(err); }
};

const staffAttendanceList = async (req, res, next) => {
  try {
    const { from, to, staff_id } = req.query;
    let sql = `SELECT sa.*, s.name AS staff_name, s.role AS staff_role, b.name AS branch_name
               FROM staff_attendance sa
               JOIN staff s ON sa.staff_id = s.staff_id
               LEFT JOIN branches b ON sa.branch_id = b.branch_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND sa.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    }
    if (staff_id) {
      const parsed = parseInt(staff_id);
      if (Number.isInteger(parsed)) {
        sql += ` AND sa.staff_id = $${idx++}`;
        params.push(parsed);
      }
    }
    if (from) { sql += ` AND sa.check_in >= $${idx++}`; params.push(from); }
    if (to) { sql += ` AND sa.check_in <= $${idx++}`; params.push(to); }

    sql += ' ORDER BY sa.check_in DESC LIMIT 200';
    const result = await query(sql, params);
    res.json({ attendance: result.rows });
  } catch (err) { next(err); }
};

module.exports = { trainerDashboard, managerDashboard, staffCheckIn, staffCheckOut, staffAttendanceList };
