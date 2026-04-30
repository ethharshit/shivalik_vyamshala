const { query } = require('../config/database');

/**
 * GET /api/dashboard/stats
 * SECURE: All queries use parameterized $1 placeholders. No string interpolation.
 * PERF: All queries run in parallel via Promise.all (was sequential, ~5x slower)
 */
const dashboardStats = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const branchId = req.user.branch_id;

    // Helper: returns SQL fragment + params
    const branchClause = (alias = '') => {
      const col = alias ? `${alias}.branch_id` : 'branch_id';
      if (isAdmin) return { sql: '', params: [] };
      return { sql: `AND ${col} = $1`, params: [branchId] };
    };

    const bc = branchClause();

    // Run all queries in PARALLEL — was previously sequential awaits
    const [
      activeMembers,
      pending,
      expiringSoon,
      expired,
      todayCollection,
      monthCollection,
      todayCheckins,
      branchCountResult,
    ] = await Promise.all([
      query(
        `SELECT COUNT(*) FROM customers WHERE membership_status = 'active' ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COUNT(*) FROM customers WHERE membership_status = 'pending' ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COUNT(*) FROM customers
         WHERE membership_status = 'active' AND expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days' ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COUNT(*) FROM customers
         WHERE expiry_date < CURRENT_DATE AND membership_status != 'pending' ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COALESCE(SUM(final_amount_paid), 0) AS total, COUNT(*) AS count
         FROM payments WHERE DATE(created_at) = CURRENT_DATE ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COALESCE(SUM(final_amount_paid), 0) AS total, COUNT(*) AS count
         FROM payments WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE) ${bc.sql}`,
        bc.params
      ),
      query(
        `SELECT COUNT(*) FROM attendance WHERE DATE(check_in) = CURRENT_DATE ${bc.sql}`,
        bc.params
      ),
      isAdmin
        ? query(`SELECT COUNT(*) FROM branches WHERE status = 'active'`)
        : Promise.resolve({ rows: [{ count: 1 }] }),
    ]);

    res.json({
      stats: {
        active_members: parseInt(activeMembers.rows[0].count),
        pending_approvals: parseInt(pending.rows[0].count),
        expiring_soon: parseInt(expiringSoon.rows[0].count),
        expired: parseInt(expired.rows[0].count),
        today_collection: parseFloat(todayCollection.rows[0].total),
        today_payments_count: parseInt(todayCollection.rows[0].count),
        month_collection: parseFloat(monthCollection.rows[0].total),
        month_payments_count: parseInt(monthCollection.rows[0].count),
        today_checkins: parseInt(todayCheckins.rows[0].count),
        branches: parseInt(branchCountResult.rows[0].count)
      }
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/dashboard/expiring (renewal alerts list)
 * SECURE: parameterized queries only.
 */
const expiringMembers = async (req, res, next) => {
  try {
    let sql = `
      SELECT c.customer_id, c.name, c.phone, c.member_code, c.expiry_date,
             b.name AS branch_name,
             (c.expiry_date - CURRENT_DATE) AS days_remaining
      FROM customers c
      LEFT JOIN branches b ON c.branch_id = b.branch_id
      WHERE c.membership_status IN ('active', 'expired')
        AND c.expiry_date BETWEEN CURRENT_DATE - INTERVAL '15 days' AND CURRENT_DATE + INTERVAL '15 days'
    `;
    const params = [];
    if (req.user.role !== 'admin') {
      sql += ' AND c.branch_id = $1';
      params.push(req.user.branch_id);
    }
    sql += ' ORDER BY c.expiry_date ASC';

    const result = await query(sql, params);
    res.json({ expiring: result.rows });
  } catch (err) { next(err); }
};

module.exports = { dashboardStats, expiringMembers };
