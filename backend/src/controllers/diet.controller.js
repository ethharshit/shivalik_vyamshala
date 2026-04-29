const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * POST /api/diet  (Trainer creates/updates diet chart)
 */
const upsertDietChart = async (req, res, next) => {
  try {
    const {
      customer_id, early_morning, breakfast, mid_morning,
      lunch, evening, dinner, post_workout, notes, valid_till
    } = req.body;

    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });

    const cust = await query('SELECT branch_id, assigned_trainer_id FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    if (req.user.role === 'trainer' && customer.assigned_trainer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your assigned members\' diet charts' });
    }

    // Check existing chart
    const existing = await query('SELECT * FROM diet_charts WHERE customer_id = $1', [customer_id]);

    let result;
    if (existing.rows.length > 0) {
      result = await query(
        `UPDATE diet_charts SET
           trainer_id = $1, early_morning = $2, breakfast = $3, mid_morning = $4,
           lunch = $5, evening = $6, dinner = $7, post_workout = $8, notes = $9, valid_till = $10
         WHERE customer_id = $11 RETURNING *`,
        [req.user.id, early_morning, breakfast, mid_morning, lunch, evening, dinner, post_workout, notes, valid_till, customer_id]
      );
    } else {
      result = await query(
        `INSERT INTO diet_charts (customer_id, branch_id, trainer_id, early_morning, breakfast, mid_morning, lunch, evening, dinner, post_workout, notes, valid_till)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
        [customer_id, customer.branch_id, req.user.id, early_morning, breakfast, mid_morning, lunch, evening, dinner, post_workout, notes, valid_till]
      );
    }

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'UPDATE_DIET', entityType: 'diet_chart', entityId: result.rows[0].chart_id, newValue: result.rows[0], ipAddress: req.ip });

    res.json({ chart: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * GET /api/diet/:customer_id
 */
const getDietChart = async (req, res, next) => {
  try {
    const { customer_id } = req.params;

    const cust = await query('SELECT * FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    if (req.user.role === 'customer' && req.user.id !== parseInt(customer_id)) {
      return res.status(403).json({ error: 'Cannot access other members\' diet' });
    }

    const result = await query(
      `SELECT d.*, s.name AS trainer_name FROM diet_charts d
       LEFT JOIN staff s ON d.trainer_id = s.staff_id
       WHERE d.customer_id = $1`,
      [customer_id]
    );

    if (result.rows.length === 0) {
      return res.json({ chart: null, message: 'No diet chart assigned yet' });
    }

    const chart = result.rows[0];

    // If customer is viewing and chart is not paid, lock it
    if (req.user.role === 'customer' && !chart.is_paid) {
      return res.json({
        chart: { is_locked: true, message: 'Please pay the diet chart fee to unlock your plan.' }
      });
    }

    res.json({ chart });
  } catch (err) { next(err); }
};

module.exports = { upsertDietChart, getDietChart };
