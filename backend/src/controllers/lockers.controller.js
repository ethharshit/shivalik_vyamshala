const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/lockers - List all lockers (filtered by branch for non-admin)
 */
const listLockers = async (req, res, next) => {
  try {
    const { branch_id, status } = req.query;
    let sql = `SELECT l.*, c.name AS customer_name, c.member_code, c.phone AS customer_phone,
                      b.name AS branch_name, b.code AS branch_code
               FROM lockers l
               LEFT JOIN customers c ON l.customer_id = c.customer_id
               LEFT JOIN branches b ON l.branch_id = b.branch_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND l.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND l.branch_id = $${idx++}`;
      params.push(branch_id);
    }
    if (status) {
      sql += ` AND l.status = $${idx++}`;
      params.push(status);
    }
    sql += ' ORDER BY l.branch_id, l.locker_number';

    const result = await query(sql, params);

    // Summary
    const summary = result.rows.reduce((acc, l) => {
      acc[l.status] = (acc[l.status] || 0) + 1;
      acc.total++;
      return acc;
    }, { total: 0, available: 0, occupied: 0, maintenance: 0 });

    res.json({ lockers: result.rows, summary });
  } catch (err) { next(err); }
};

/**
 * POST /api/lockers - Create new locker (admin only)
 */
const createLocker = async (req, res, next) => {
  try {
    const { branch_id, locker_number } = req.body;
    if (!branch_id || !locker_number) {
      return res.status(400).json({ error: 'branch_id and locker_number required' });
    }
    const result = await query(
      `INSERT INTO lockers (branch_id, locker_number, status) VALUES ($1, $2, 'available') RETURNING *`,
      [branch_id, locker_number]
    );
    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_LOCKER', entityType: 'locker', entityId: result.rows[0].locker_id, ipAddress: req.ip });
    res.status(201).json({ locker: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * POST /api/lockers/:id/assign - Assign locker to a customer
 */
const assignLocker = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { customer_id, expiry_date } = req.body;
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });

    const locker = await query('SELECT * FROM lockers WHERE locker_id = $1', [id]);
    if (locker.rows.length === 0) return res.status(404).json({ error: 'Locker not found' });
    if (locker.rows[0].status === 'occupied') {
      return res.status(400).json({ error: 'Locker already occupied' });
    }
    if (req.user.role !== 'admin' && locker.rows[0].branch_id !== req.user.branch_id) {
      return res.status(403).json({ error: 'Cannot assign lockers from other branches' });
    }

    const result = await query(
      `UPDATE lockers SET customer_id = $1, status = 'occupied', assigned_at = NOW(), expiry_date = $2
       WHERE locker_id = $3 RETURNING *`,
      [customer_id, expiry_date || null, id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'ASSIGN_LOCKER', entityType: 'locker', entityId: id, newValue: result.rows[0], ipAddress: req.ip });
    res.json({ locker: result.rows[0], message: 'Locker assigned successfully' });
  } catch (err) { next(err); }
};

/**
 * POST /api/lockers/:id/release - Release a locker
 */
const releaseLocker = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE lockers SET customer_id = NULL, status = 'available', assigned_at = NULL, expiry_date = NULL
       WHERE locker_id = $1 RETURNING *`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Locker not found' });

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'RELEASE_LOCKER', entityType: 'locker', entityId: id, ipAddress: req.ip });
    res.json({ locker: result.rows[0], message: 'Locker released' });
  } catch (err) { next(err); }
};

/**
 * PUT /api/lockers/:id - Update locker status (e.g., maintenance)
 */
const updateLocker = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const result = await query(
      `UPDATE lockers SET status = COALESCE($1, status) WHERE locker_id = $2 RETURNING *`,
      [status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Locker not found' });
    res.json({ locker: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listLockers, createLocker, assignLocker, releaseLocker, updateLocker };
