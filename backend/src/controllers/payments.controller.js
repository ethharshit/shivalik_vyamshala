const { query, pool } = require('../config/database');
const { addDays, formatDate, generateReceiptNumber } = require('../utils/helpers');
const { logAction } = require('../services/audit');

/**
 * POST /api/payments
 * KEY FEATURE: Price Snapshot - stores price AT TIME OF PAYMENT
 * Past payments NEVER change when admin updates pricing.
 */
const recordPayment = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      customer_id,
      plan_id,                    // membership plan id
      include_admission = false,  // first time member?
      diet_plan_id,               // optional: diet chart fee
      locker_plan_id,             // optional
      pt_plan_id,                 // optional
      discount_applied = 0,
      discount_reason = '',
      payment_mode,               // cash | upi | card
      dues_remaining = 0,
      notes
    } = req.body;

    if (!customer_id || !plan_id || !payment_mode) {
      return res.status(400).json({ error: 'customer_id, plan_id, payment_mode are required' });
    }

    // Get customer
    const cust = await client.query('SELECT * FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    // Branch isolation
    if (req.user.role !== 'admin' && customer.branch_id !== req.user.branch_id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Cannot record payment for other branches' });
    }

    // Fetch CURRENT prices (these become the SNAPSHOT)
    const planResult = await client.query('SELECT * FROM pricing_plans WHERE plan_id = $1 AND is_active = TRUE', [plan_id]);
    if (planResult.rows.length === 0) return res.status(400).json({ error: 'Membership plan not found or inactive' });
    const plan = planResult.rows[0];

    let admission_fee = 0;
    if (include_admission) {
      const ar = await client.query("SELECT price FROM pricing_plans WHERE plan_type = 'admission' AND is_active = TRUE LIMIT 1");
      admission_fee = ar.rows[0]?.price || 0;
    }

    let diet_fee = 0;
    if (diet_plan_id) {
      const dr = await client.query('SELECT price FROM pricing_plans WHERE plan_id = $1 AND is_active = TRUE', [diet_plan_id]);
      diet_fee = dr.rows[0]?.price || 0;
    }

    let locker_fee = 0;
    if (locker_plan_id) {
      const lr = await client.query('SELECT price FROM pricing_plans WHERE plan_id = $1 AND is_active = TRUE', [locker_plan_id]);
      locker_fee = lr.rows[0]?.price || 0;
    }

    let pt_fee = 0;
    if (pt_plan_id) {
      const pr = await client.query('SELECT price FROM pricing_plans WHERE plan_id = $1 AND is_active = TRUE', [pt_plan_id]);
      pt_fee = pr.rows[0]?.price || 0;
    }

    // Calculate dates
    const startDate = new Date();
    const expiryDate = addDays(startDate, plan.duration_days);

    // Calculate final amount
    const totalBeforeDiscount = parseFloat(plan.price) + parseFloat(admission_fee) + parseFloat(diet_fee) + parseFloat(locker_fee) + parseFloat(pt_fee);
    const finalAmount = totalBeforeDiscount - parseFloat(discount_applied);

    const status = parseFloat(dues_remaining) > 0 ? 'partial' : 'paid';
    const receiptNumber = generateReceiptNumber();

    // INSERT PAYMENT WITH PRICE SNAPSHOT
    const paymentResult = await client.query(
      `INSERT INTO payments (
         customer_id, branch_id, plan_id,
         plan_name, plan_duration, price_at_time,
         admission_fee_at_time, diet_fee_at_time, locker_fee_at_time, pt_fee_at_time,
         discount_applied, discount_reason, final_amount_paid,
         payment_mode, dues_remaining, status,
         start_date, expiry_date,
         notes, receipt_number, recorded_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
       RETURNING *`,
      [
        customer_id, customer.branch_id, plan_id,
        plan.plan_name, plan.duration_days, plan.price,    // <-- SNAPSHOT
        admission_fee, diet_fee, locker_fee, pt_fee,
        discount_applied, discount_reason, finalAmount,
        payment_mode, dues_remaining, status,
        formatDate(startDate), formatDate(expiryDate),
        notes, receiptNumber, req.user.id
      ]
    );

    // Update customer membership status & expiry
    await client.query(
      `UPDATE customers SET
         membership_status = CASE WHEN membership_status = 'pending' THEN membership_status ELSE 'active' END,
         expiry_date = $1
       WHERE customer_id = $2`,
      [formatDate(expiryDate), customer_id]
    );

    await client.query('COMMIT');

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'RECORD_PAYMENT',
      entityType: 'payment', entityId: paymentResult.rows[0].payment_id,
      newValue: paymentResult.rows[0], ipAddress: req.ip, branchId: customer.branch_id
    });

    res.status(201).json({
      payment: paymentResult.rows[0],
      message: `Payment of ₹${finalAmount} recorded. Receipt: ${receiptNumber}`
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * GET /api/payments?customer_id=...
 */
const listPayments = async (req, res, next) => {
  try {
    const { customer_id, branch_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let sql = `SELECT p.*, c.name AS customer_name, c.member_code, b.name AS branch_name,
                      s.name AS recorded_by_name
               FROM payments p
               LEFT JOIN customers c ON p.customer_id = c.customer_id
               LEFT JOIN branches b ON p.branch_id = b.branch_id
               LEFT JOIN staff s ON p.recorded_by = s.staff_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND p.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND p.branch_id = $${idx++}`;
      params.push(branch_id);
    }

    if (customer_id) {
      sql += ` AND p.customer_id = $${idx++}`;
      params.push(customer_id);
    }

    sql += ` ORDER BY p.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    res.json({ payments: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/payments/:id - get receipt
 */
const getPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT p.*, c.name AS customer_name, c.phone AS customer_phone, c.member_code,
              b.name AS branch_name, b.address AS branch_address,
              s.name AS recorded_by_name
       FROM payments p
       LEFT JOIN customers c ON p.customer_id = c.customer_id
       LEFT JOIN branches b ON p.branch_id = b.branch_id
       LEFT JOIN staff s ON p.recorded_by = s.staff_id
       WHERE p.payment_id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Payment not found' });
    res.json({ payment: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * GET /api/payments/dashboard/today  (today's collection summary)
 */
const todayCollection = async (req, res, next) => {
  try {
    let sql = `
      SELECT
        payment_mode,
        SUM(final_amount_paid) AS total,
        COUNT(*) AS count
      FROM payments
      WHERE DATE(created_at) = CURRENT_DATE
    `;
    const params = [];
    if (req.user.role !== 'admin') {
      sql += ' AND branch_id = $1';
      params.push(req.user.branch_id);
    }
    sql += ' GROUP BY payment_mode';

    const result = await query(sql, params);

    const summary = { cash: 0, upi: 0, card: 0, total: 0, count: 0 };
    result.rows.forEach(r => {
      summary[r.payment_mode] = parseFloat(r.total);
      summary.total += parseFloat(r.total);
      summary.count += parseInt(r.count);
    });

    res.json({ summary, breakdown: result.rows });
  } catch (err) { next(err); }
};

module.exports = { recordPayment, listPayments, getPayment, todayCollection };
