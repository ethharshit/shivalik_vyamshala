const { query } = require('../config/database');

/**
 * GET /api/reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD&branch_id=
 */
const revenueReport = async (req, res, next) => {
  try {
    const { from, to, branch_id } = req.query;

    const fromDate = from || new Date(new Date().setDate(1)).toISOString().split('T')[0]; // 1st of current month
    const toDate = to || new Date().toISOString().split('T')[0];

    let branchFilter = '';
    const params = [fromDate, toDate];
    if (req.user.role !== 'admin') {
      branchFilter = ' AND branch_id = $3';
      params.push(req.user.branch_id);
    } else if (branch_id) {
      branchFilter = ' AND branch_id = $3';
      params.push(branch_id);
    }

    // Total revenue
    const total = await query(
      `SELECT COALESCE(SUM(final_amount_paid), 0) AS total, COUNT(*) AS count
       FROM payments WHERE DATE(created_at) BETWEEN $1 AND $2${branchFilter}`,
      params
    );

    // Daily breakdown
    const daily = await query(
      `SELECT DATE(created_at) AS date,
              SUM(final_amount_paid) AS revenue,
              COUNT(*) AS payments
       FROM payments WHERE DATE(created_at) BETWEEN $1 AND $2${branchFilter}
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      params
    );

    // By payment mode
    const byMode = await query(
      `SELECT payment_mode, SUM(final_amount_paid) AS total, COUNT(*) AS count
       FROM payments WHERE DATE(created_at) BETWEEN $1 AND $2${branchFilter}
       GROUP BY payment_mode`,
      params
    );

    // By plan type
    const byPlan = await query(
      `SELECT plan_name, SUM(final_amount_paid) AS total, COUNT(*) AS count
       FROM payments WHERE DATE(created_at) BETWEEN $1 AND $2${branchFilter}
       GROUP BY plan_name ORDER BY total DESC`,
      params
    );

    // By branch (admin only)
    let byBranch = null;
    if (req.user.role === 'admin') {
      const result = await query(
        `SELECT b.name AS branch_name, b.code,
                COALESCE(SUM(p.final_amount_paid), 0) AS total,
                COUNT(p.payment_id) AS count
         FROM branches b
         LEFT JOIN payments p ON b.branch_id = p.branch_id
           AND DATE(p.created_at) BETWEEN $1 AND $2
         GROUP BY b.branch_id, b.name, b.code ORDER BY total DESC`,
        [fromDate, toDate]
      );
      byBranch = result.rows;
    }

    res.json({
      period: { from: fromDate, to: toDate },
      summary: {
        total_revenue: parseFloat(total.rows[0].total),
        total_payments: parseInt(total.rows[0].count),
      },
      daily: daily.rows,
      by_mode: byMode.rows,
      by_plan: byPlan.rows,
      by_branch: byBranch
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/reports/members-growth
 */
const membersGrowth = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const fromDate = from || new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString().split('T')[0];
    const toDate = to || new Date().toISOString().split('T')[0];

    let branchFilter = '';
    const params = [fromDate, toDate];
    if (req.user.role !== 'admin') {
      branchFilter = ' AND branch_id = $3';
      params.push(req.user.branch_id);
    }

    // Monthly new members
    const monthly = await query(
      `SELECT DATE_TRUNC('month', created_at)::date AS month,
              COUNT(*) AS new_members
       FROM customers
       WHERE created_at BETWEEN $1 AND $2${branchFilter}
       GROUP BY month ORDER BY month ASC`,
      params
    );

    // Active vs Pending vs Expired counts
    const statusBreakdown = await query(
      `SELECT membership_status, COUNT(*) AS count FROM customers
       ${req.user.role !== 'admin' ? `WHERE branch_id = $1` : ''}
       GROUP BY membership_status`,
      req.user.role !== 'admin' ? [req.user.branch_id] : []
    );

    res.json({
      period: { from: fromDate, to: toDate },
      monthly_new: monthly.rows,
      status_breakdown: statusBreakdown.rows
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/reports/attendance-trends
 */
const attendanceTrends = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || 30);
    let branchFilter = '';
    const params = [days];
    if (req.user.role !== 'admin') {
      branchFilter = ' AND branch_id = $2';
      params.push(req.user.branch_id);
    }

    const result = await query(
      `SELECT DATE(check_in) AS date, COUNT(*) AS checkins, COUNT(DISTINCT customer_id) AS unique_members
       FROM attendance
       WHERE check_in >= NOW() - ($1::int * INTERVAL '1 day')${branchFilter}
       GROUP BY DATE(check_in) ORDER BY date ASC`,
      params
    );

    res.json({ days_window: days, trends: result.rows });
  } catch (err) { next(err); }
};

module.exports = { revenueReport, membersGrowth, attendanceTrends };
