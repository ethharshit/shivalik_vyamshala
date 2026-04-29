const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/staff (admin sees all, manager sees branch)
 */
const listStaff = async (req, res, next) => {
  try {
    const { role, branch_id } = req.query;

    let sql = `SELECT s.staff_id, s.name, s.phone, s.email, s.role, s.salary,
                      s.status, s.last_login, s.created_at,
                      b.name AS branch_name, b.code AS branch_code
               FROM staff s
               LEFT JOIN branches b ON s.branch_id = b.branch_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND s.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND s.branch_id = $${idx++}`;
      params.push(branch_id);
    }

    if (role) {
      sql += ` AND s.role = $${idx++}`;
      params.push(role);
    }

    sql += ' ORDER BY s.role, s.name';
    const result = await query(sql, params);
    res.json({ staff: result.rows });
  } catch (err) { next(err); }
};

/**
 * POST /api/staff (admin only)
 */
const createStaff = async (req, res, next) => {
  try {
    const { branch_id, name, phone, email, role, salary } = req.body;
    if (!name || !phone || !role || !branch_id) {
      return res.status(400).json({ error: 'name, phone, role, and branch_id are required' });
    }

    if (!['admin', 'manager', 'receptionist', 'trainer'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const result = await query(
      `INSERT INTO staff (branch_id, name, phone, email, role, salary, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'active') RETURNING *`,
      [branch_id, name, phone, email, role, salary || 0]
    );

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'CREATE_STAFF',
      entityType: 'staff', entityId: result.rows[0].staff_id, newValue: result.rows[0], ipAddress: req.ip
    });

    // Don't return password_hash
    const { password_hash, ...safe } = result.rows[0];
    res.status(201).json({ staff: safe });
  } catch (err) { next(err); }
};

/**
 * PUT /api/staff/:id (admin only)
 */
const updateStaff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, salary, status, branch_id } = req.body;

    const result = await query(
      `UPDATE staff SET
         name = COALESCE($1, name),
         email = COALESCE($2, email),
         salary = COALESCE($3, salary),
         status = COALESCE($4, status),
         branch_id = COALESCE($5, branch_id)
       WHERE staff_id = $6 RETURNING *`,
      [name, email, salary, status, branch_id, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Staff not found' });

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'UPDATE_STAFF',
      entityType: 'staff', entityId: id, newValue: result.rows[0], ipAddress: req.ip
    });

    const { password_hash, ...safe } = result.rows[0];
    res.json({ staff: safe });
  } catch (err) { next(err); }
};

/**
 * GET /api/staff/trainers (any staff can see trainers in their branch - for assignment)
 */
const listTrainers = async (req, res, next) => {
  try {
    const branchId = req.query.branch_id || req.user.branch_id;
    const result = await query(
      `SELECT staff_id, name, phone FROM staff WHERE role = 'trainer' AND branch_id = $1 AND status = 'active' ORDER BY name`,
      [branchId]
    );
    res.json({ trainers: result.rows });
  } catch (err) { next(err); }
};

module.exports = { listStaff, createStaff, updateStaff, listTrainers };
