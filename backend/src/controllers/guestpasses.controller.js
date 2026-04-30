const { query } = require('../config/database');
const { addDays, formatDate } = require('../utils/helpers');
const { logAction } = require('../services/audit');

/**
 * GET /api/guest-passes
 */
const listGuestPasses = async (req, res, next) => {
  try {
    const { from, to, status } = req.query;
    let sql = `SELECT g.*, b.name AS branch_name, s.name AS sold_by_name,
                      c.name AS referrer_name, c.member_code AS referrer_code
               FROM guest_passes g
               LEFT JOIN branches b ON g.branch_id = b.branch_id
               LEFT JOIN staff s ON g.sold_by = s.staff_id
               LEFT JOIN customers c ON g.referred_by = c.customer_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND g.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    }
    if (from) { sql += ` AND g.created_at >= $${idx++}`; params.push(from); }
    if (to) { sql += ` AND g.created_at <= $${idx++}`; params.push(to); }
    if (status === 'active') { sql += ` AND g.valid_till >= CURRENT_DATE`; }
    if (status === 'expired') { sql += ` AND g.valid_till < CURRENT_DATE`; }

    sql += ' ORDER BY g.created_at DESC LIMIT 200';
    const result = await query(sql, params);

    // Stats
    const today = await query(
      `SELECT COUNT(*) AS sold_today, COALESCE(SUM(price_paid), 0) AS revenue_today
       FROM guest_passes WHERE DATE(created_at) = CURRENT_DATE
       ${req.user.role !== 'admin' ? 'AND branch_id = $1' : ''}`,
      req.user.role !== 'admin' ? [req.user.branch_id] : []
    );

    res.json({
      passes: result.rows,
      stats: {
        sold_today: parseInt(today.rows[0].sold_today),
        revenue_today: parseFloat(today.rows[0].revenue_today)
      }
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/guest-passes - Sell new pass
 */
const sellGuestPass = async (req, res, next) => {
  try {
    const { guest_name, guest_phone, pass_type, price_paid, payment_mode, referred_by, notes } = req.body;
    if (!guest_name || !pass_type || price_paid === undefined || !payment_mode) {
      return res.status(400).json({ error: 'guest_name, pass_type, price_paid, payment_mode required' });
    }

    const days = pass_type === 'day' ? 1 : pass_type === 'weekly' ? 7 : 1;
    const validFrom = new Date();
    const validTill = addDays(validFrom, days - 1);

    const result = await query(
      `INSERT INTO guest_passes (
         branch_id, guest_name, guest_phone, pass_type,
         valid_from, valid_till, price_paid, payment_mode,
         referred_by, notes, sold_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [req.user.branch_id, guest_name, guest_phone || null, pass_type,
       formatDate(validFrom), formatDate(validTill), price_paid, payment_mode,
       referred_by || null, notes || null, req.user.id]
    );

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'SELL_GUEST_PASS',
      entityType: 'guest_pass', entityId: result.rows[0].pass_id,
      newValue: result.rows[0], ipAddress: req.ip, branchId: req.user.branch_id
    });

    res.status(201).json({
      pass: result.rows[0],
      message: `Guest pass sold to ${guest_name} (₹${price_paid}, valid till ${formatDate(validTill)})`
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/guest-passes/:id/convert - Mark guest as converted to member
 */
const convertGuestPass = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE guest_passes SET converted_to_member = TRUE WHERE pass_id = $1 RETURNING *`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Pass not found' });
    res.json({ pass: result.rows[0], message: 'Guest converted to member' });
  } catch (err) { next(err); }
};

module.exports = { listGuestPasses, sellGuestPass, convertGuestPass };
