const { query } = require('../config/database');

/**
 * GET /api/alerts/my  - get current user's alerts (customer or staff)
 */
const myAlerts = async (req, res, next) => {
  try {
    const isCustomer = req.user.role === 'customer';
    let sql = `SELECT * FROM alerts WHERE `;
    const params = [];

    if (isCustomer) {
      sql += 'customer_id = $1';
      params.push(req.user.id);
    } else {
      sql += 'staff_id = $1';
      params.push(req.user.id);
    }

    sql += ' AND is_dismissed = FALSE ORDER BY created_at DESC LIMIT 50';

    const result = await query(sql, params);
    res.json({ alerts: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/alerts/unread-count
 */
const unreadCount = async (req, res, next) => {
  try {
    const isCustomer = req.user.role === 'customer';
    const sql = isCustomer
      ? 'SELECT COUNT(*) FROM alerts WHERE customer_id = $1 AND is_read = FALSE AND is_dismissed = FALSE'
      : 'SELECT COUNT(*) FROM alerts WHERE staff_id = $1 AND is_read = FALSE AND is_dismissed = FALSE';
    const result = await query(sql, [req.user.id]);
    res.json({ unread: parseInt(result.rows[0].count) });
  } catch (err) { next(err); }
};

/**
 * PUT /api/alerts/:id/read
 */
const markRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query(`UPDATE alerts SET is_read = TRUE WHERE alert_id = $1`, [id]);
    res.json({ success: true });
  } catch (err) { next(err); }
};

/**
 * PUT /api/alerts/:id/dismiss
 */
const dismiss = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query(`UPDATE alerts SET is_dismissed = TRUE WHERE alert_id = $1`, [id]);
    res.json({ success: true });
  } catch (err) { next(err); }
};

/**
 * POST /api/alerts/renewal-request  (customer requests renewal - creates alert for receptionist)
 */
const requestRenewal = async (req, res, next) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can request renewals' });
    }

    // Find receptionists in the customer's branch
    const recept = await query(
      `SELECT staff_id FROM staff WHERE role = 'receptionist' AND branch_id = $1 AND status = 'active'`,
      [req.user.branch_id]
    );

    const cust = await query('SELECT name, phone, member_code FROM customers WHERE customer_id = $1', [req.user.id]);
    const member = cust.rows[0];

    // Create alerts for each receptionist
    for (const r of recept.rows) {
      await query(
        `INSERT INTO alerts (staff_id, branch_id, type, title, message)
         VALUES ($1, $2, 'renewal_request', $3, $4)`,
        [
          r.staff_id, req.user.branch_id,
          `Renewal request from ${member.name}`,
          `${member.name} (${member.member_code}, ${member.phone}) has requested to renew their membership. Please contact them to process payment.`
        ]
      );
    }

    res.json({ success: true, message: 'Renewal request sent to reception. They will contact you soon!' });
  } catch (err) { next(err); }
};

module.exports = { myAlerts, unreadCount, markRead, dismiss, requestRenewal };
