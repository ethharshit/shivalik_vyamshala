const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * POST /api/feedback - Customer submits feedback
 */
const submitFeedback = async (req, res, next) => {
  try {
    const { type, subject, message, rating, is_anonymous } = req.body;
    if (!message || message.trim().length < 5) {
      return res.status(400).json({ error: 'Message must be at least 5 characters' });
    }

    let customer_id, branch_id;
    if (req.user.role === 'customer') {
      customer_id = req.user.id;
      branch_id = req.user.branch_id;
    } else {
      // Staff submitting on behalf
      customer_id = req.body.customer_id;
      if (!customer_id) return res.status(400).json({ error: 'customer_id required' });
      const cust = await query('SELECT branch_id FROM customers WHERE customer_id = $1', [customer_id]);
      if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
      branch_id = cust.rows[0].branch_id;
    }

    const result = await query(
      `INSERT INTO feedback (customer_id, branch_id, type, subject, message, rating, is_anonymous)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [customer_id, branch_id, type || 'general', subject || null, message, rating || null, is_anonymous || false]
    );

    res.status(201).json({
      feedback: result.rows[0],
      message: 'Thank you for your feedback! We will review it soon.'
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/feedback - Admin/manager views all feedback
 */
const listFeedback = async (req, res, next) => {
  try {
    const { status, type, branch_id } = req.query;
    let sql = `SELECT f.*,
                 CASE WHEN f.is_anonymous THEN 'Anonymous' ELSE c.name END AS customer_name,
                 CASE WHEN f.is_anonymous THEN NULL ELSE c.member_code END AS member_code,
                 CASE WHEN f.is_anonymous THEN NULL ELSE c.phone END AS customer_phone,
                 b.name AS branch_name,
                 s.name AS responded_by_name
               FROM feedback f
               LEFT JOIN customers c ON f.customer_id = c.customer_id
               LEFT JOIN branches b ON f.branch_id = b.branch_id
               LEFT JOIN staff s ON f.responded_by = s.staff_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND f.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND f.branch_id = $${idx++}`;
      params.push(branch_id);
    }
    if (status) { sql += ` AND f.status = $${idx++}`; params.push(status); }
    if (type) { sql += ` AND f.type = $${idx++}`; params.push(type); }

    sql += ' ORDER BY f.created_at DESC LIMIT 100';
    const result = await query(sql, params);

    // Stats
    const stats = result.rows.reduce((acc, f) => {
      acc.total++;
      acc[f.status] = (acc[f.status] || 0) + 1;
      return acc;
    }, { total: 0, open: 0, in_progress: 0, resolved: 0, dismissed: 0 });

    res.json({ feedback: result.rows, stats });
  } catch (err) { next(err); }
};

/**
 * GET /api/feedback/my - Customer views their own feedback
 */
const myFeedback = async (req, res, next) => {
  try {
    const customerId = req.user.role === 'customer' ? req.user.id : req.query.customer_id;
    const result = await query(
      `SELECT f.*, s.name AS responded_by_name FROM feedback f
       LEFT JOIN staff s ON f.responded_by = s.staff_id
       WHERE f.customer_id = $1 ORDER BY f.created_at DESC`,
      [customerId]
    );
    res.json({ feedback: result.rows });
  } catch (err) { next(err); }
};

/**
 * PUT /api/feedback/:id/respond - Admin/manager responds to feedback
 */
const respondToFeedback = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { admin_response, status } = req.body;
    if (!admin_response && !status) return res.status(400).json({ error: 'Response or status required' });

    const result = await query(
      `UPDATE feedback SET
         admin_response = COALESCE($1, admin_response),
         status = COALESCE($2, status),
         responded_by = $3,
         responded_at = NOW()
       WHERE feedback_id = $4 RETURNING *`,
      [admin_response, status, req.user.id, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Feedback not found' });

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'RESPOND_FEEDBACK', entityType: 'feedback', entityId: id, ipAddress: req.ip });
    res.json({ feedback: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { submitFeedback, listFeedback, myFeedback, respondToFeedback };
