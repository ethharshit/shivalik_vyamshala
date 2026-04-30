const { query } = require('../config/database');
const { calculateBMI, getBMICategory } = require('../utils/helpers');
const { logAction } = require('../services/audit');

/**
 * POST /api/bmi
 * Trainer adds new body metrics record (creates new entry, doesn't overwrite)
 */
const addBMI = async (req, res, next) => {
  try {
    const { customer_id, weight, body_fat, muscle_mass, notes } = req.body;
    if (!customer_id || !weight) return res.status(400).json({ error: 'customer_id and weight required' });

    // Get customer height
    const cust = await query('SELECT branch_id, height_cm, assigned_trainer_id FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    if (req.user.role === 'trainer' && customer.assigned_trainer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only update assigned members' });
    }
    if (req.user.role !== 'admin' && req.user.role !== 'trainer' && customer.branch_id !== req.user.branch_id) {
      return res.status(403).json({ error: 'Branch mismatch' });
    }

    const bmi = calculateBMI(weight, customer.height_cm);

    const result = await query(
      `INSERT INTO body_metrics (customer_id, branch_id, weight, height_cm, bmi, body_fat, muscle_mass, notes, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [customer_id, customer.branch_id, weight, customer.height_cm, bmi, body_fat, muscle_mass, notes, req.user.id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'ADD_BMI', entityType: 'body_metrics', entityId: result.rows[0].id, newValue: result.rows[0], ipAddress: req.ip, branchId: customer.branch_id });

    res.status(201).json({
      metric: { ...result.rows[0], category: getBMICategory(bmi) }
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/bmi/:customer_id  - history
 */
const getBMIHistory = async (req, res, next) => {
  try {
    const { customer_id } = req.params;

    const cust = await query('SELECT * FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    if (req.user.role === 'customer' && req.user.id !== parseInt(customer_id)) {
      return res.status(403).json({ error: 'Cannot access other members BMI' });
    }
    if (req.user.role === 'trainer' && customer.assigned_trainer_id !== req.user.id) {
      return res.status(403).json({ error: 'Cannot access this member' });
    }
    if (req.user.role !== 'admin' && req.user.role !== 'trainer' && req.user.role !== 'customer' && customer.branch_id !== req.user.branch_id) {
      return res.status(403).json({ error: 'Branch mismatch' });
    }

    const result = await query(
      `SELECT * FROM body_metrics WHERE customer_id = $1 ORDER BY recorded_at ASC`,
      [customer_id]
    );

    const history = result.rows.map(r => ({ ...r, category: getBMICategory(r.bmi) }));

    res.json({
      customer: {
        name: customer.name,
        member_code: customer.member_code,
        admission_date: customer.admission_date,
        initial_weight: customer.initial_weight,
        initial_bmi: customer.initial_bmi
      },
      history,
      progress: {
        starting_bmi: customer.initial_bmi,
        current_bmi: history[history.length - 1]?.bmi || customer.initial_bmi,
        starting_weight: customer.initial_weight,
        current_weight: history[history.length - 1]?.weight || customer.initial_weight,
        bmi_change: history.length > 0 ? (history[history.length - 1].bmi - customer.initial_bmi).toFixed(2) : 0,
        weight_change: history.length > 0 ? (history[history.length - 1].weight - customer.initial_weight).toFixed(2) : 0
      }
    });
  } catch (err) { next(err); }
};

module.exports = { addBMI, getBMIHistory };
