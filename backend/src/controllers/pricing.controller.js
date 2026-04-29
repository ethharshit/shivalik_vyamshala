const { query, pool } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/pricing
 */
const listPlans = async (req, res, next) => {
  try {
    const { type, branch_id } = req.query;
    let sql = `SELECT p.*, b.name AS branch_name FROM pricing_plans p
               LEFT JOIN branches b ON p.branch_id = b.branch_id
               WHERE p.is_active = TRUE`;
    const params = [];
    let idx = 1;
    if (type) { sql += ` AND p.plan_type = $${idx++}`; params.push(type); }
    if (branch_id) { sql += ` AND (p.branch_id = $${idx++} OR p.branch_id IS NULL)`; params.push(branch_id); }
    sql += ' ORDER BY p.plan_type, p.duration_days';
    const result = await query(sql, params);
    res.json({ plans: result.rows });
  } catch (err) { next(err); }
};

/**
 * POST /api/pricing  (Admin only)
 */
const createPlan = async (req, res, next) => {
  try {
    const { branch_id, plan_type, plan_name, duration_days, price } = req.body;
    if (!plan_type || !plan_name || price === undefined) {
      return res.status(400).json({ error: 'plan_type, plan_name, and price are required' });
    }
    const result = await query(
      `INSERT INTO pricing_plans (branch_id, plan_type, plan_name, duration_days, price, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [branch_id || null, plan_type, plan_name, duration_days || 0, price, req.user.id]
    );
    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_PLAN', entityType: 'pricing_plan', entityId: result.rows[0].plan_id, newValue: result.rows[0], ipAddress: req.ip });
    res.status(201).json({ plan: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/pricing/:id  (Admin only)
 * IMPORTANT: Updating price logs to price_history. Past payments are NOT affected (snapshot system).
 */
const updatePlan = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { plan_name, price, is_active, reason } = req.body;

    if (price === undefined && !plan_name && is_active === undefined) {
      return res.status(400).json({ error: 'At least one field to update' });
    }

    const oldResult = await client.query('SELECT * FROM pricing_plans WHERE plan_id = $1', [id]);
    if (oldResult.rows.length === 0) return res.status(404).json({ error: 'Plan not found' });
    const oldPlan = oldResult.rows[0];

    // If price is being changed, require a reason and log to history
    if (price !== undefined && parseFloat(price) !== parseFloat(oldPlan.price)) {
      if (!reason || reason.trim().length < 3) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Reason is required when changing price (min 3 chars)' });
      }

      await client.query(
        `INSERT INTO price_history (plan_id, old_price, new_price, reason, effective_from, changed_by)
         VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)`,
        [id, oldPlan.price, price, reason, req.user.id]
      );
    }

    const result = await client.query(
      `UPDATE pricing_plans SET
         plan_name = COALESCE($1, plan_name),
         price = COALESCE($2, price),
         is_active = COALESCE($3, is_active)
       WHERE plan_id = $4 RETURNING *`,
      [plan_name, price, is_active, id]
    );

    await client.query('COMMIT');
    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'UPDATE_PLAN',
      entityType: 'pricing_plan', entityId: id, oldValue: oldPlan, newValue: result.rows[0], ipAddress: req.ip
    });

    res.json({ plan: result.rows[0], message: 'Plan updated. Past payments are NOT affected (price snapshot system).' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * GET /api/pricing/:id/history  (Admin only)
 */
const priceHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT ph.*, s.name AS changed_by_name
       FROM price_history ph
       LEFT JOIN staff s ON ph.changed_by = s.staff_id
       WHERE ph.plan_id = $1 ORDER BY ph.changed_at DESC`,
      [id]
    );
    res.json({ history: result.rows });
  } catch (err) { next(err); }
};

module.exports = { listPlans, createPlan, updatePlan, priceHistory };
