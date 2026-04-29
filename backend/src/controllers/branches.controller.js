const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/branches
 * Admin sees all, others see only their branch
 */
const listBranches = async (req, res, next) => {
  try {
    let sql, params;
    if (req.user.role === 'admin') {
      sql = 'SELECT * FROM branches ORDER BY branch_id ASC';
      params = [];
    } else {
      sql = 'SELECT * FROM branches WHERE branch_id = $1';
      params = [req.user.branch_id];
    }
    const result = await query(sql, params);
    res.json({ branches: result.rows });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/branches  (Admin only)
 */
const createBranch = async (req, res, next) => {
  try {
    const { name, code, city, address, phone } = req.body;
    if (!name || !code) return res.status(400).json({ error: 'Name and code are required' });

    const result = await query(
      `INSERT INTO branches (name, code, city, address, phone, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, code.toUpperCase(), city, address, phone, req.user.id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_BRANCH', entityType: 'branch', entityId: result.rows[0].branch_id, newValue: result.rows[0], ipAddress: req.ip });
    res.status(201).json({ branch: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/branches/:id (Admin only)
 */
const updateBranch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, city, address, phone, status } = req.body;

    const oldResult = await query('SELECT * FROM branches WHERE branch_id = $1', [id]);
    if (oldResult.rows.length === 0) return res.status(404).json({ error: 'Branch not found' });

    const result = await query(
      `UPDATE branches SET
         name = COALESCE($1, name),
         city = COALESCE($2, city),
         address = COALESCE($3, address),
         phone = COALESCE($4, phone),
         status = COALESCE($5, status)
       WHERE branch_id = $6 RETURNING *`,
      [name, city, address, phone, status, id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'UPDATE_BRANCH', entityType: 'branch', entityId: id, oldValue: oldResult.rows[0], newValue: result.rows[0], ipAddress: req.ip });
    res.json({ branch: result.rows[0] });
  } catch (err) { next(err); }
};

const getBranch = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user.role !== 'admin' && parseInt(id) !== req.user.branch_id) {
      return res.status(403).json({ error: 'Cannot access other branches' });
    }
    const result = await query('SELECT * FROM branches WHERE branch_id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Branch not found' });
    res.json({ branch: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listBranches, createBranch, updateBranch, getBranch };
