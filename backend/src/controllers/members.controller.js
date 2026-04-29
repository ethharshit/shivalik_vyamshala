const { query, pool } = require('../config/database');
const { calculateBMI, getBMICategory, generateMemberCode, addDays, formatDate } = require('../utils/helpers');
const { logAction } = require('../services/audit');

/**
 * GET /api/members
 * Filters: status, branch_id, search
 */
const listMembers = async (req, res, next) => {
  try {
    const { status, search, branch_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let sql = `
      SELECT c.*, b.name AS branch_name, b.code AS branch_code,
        s.name AS trainer_name
      FROM customers c
      LEFT JOIN branches b ON c.branch_id = b.branch_id
      LEFT JOIN staff s ON c.assigned_trainer_id = s.staff_id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    // Branch isolation for non-admin
    if (req.user.role !== 'admin') {
      sql += ` AND c.branch_id = $${paramIdx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND c.branch_id = $${paramIdx++}`;
      params.push(branch_id);
    }

    // Trainer can only see assigned members
    if (req.user.role === 'trainer') {
      sql += ` AND c.assigned_trainer_id = $${paramIdx++}`;
      params.push(req.user.id);
    }

    if (status) {
      sql += ` AND c.membership_status = $${paramIdx++}`;
      params.push(status);
    }

    if (search) {
      sql += ` AND (c.name ILIKE $${paramIdx} OR c.phone ILIKE $${paramIdx} OR c.member_code ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    sql += ` ORDER BY c.created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
    params.push(limit, offset);

    // Build count query in parallel
    let countSql = `SELECT COUNT(*) FROM customers c WHERE 1=1`;
    const countParams = [];
    let cIdx = 1;
    if (req.user.role !== 'admin') {
      countSql += ` AND c.branch_id = $${cIdx++}`;
      countParams.push(req.user.branch_id);
    } else if (branch_id) {
      countSql += ` AND c.branch_id = $${cIdx++}`;
      countParams.push(branch_id);
    }
    if (req.user.role === 'trainer') {
      countSql += ` AND c.assigned_trainer_id = $${cIdx++}`;
      countParams.push(req.user.id);
    }
    if (status) {
      countSql += ` AND c.membership_status = $${cIdx++}`;
      countParams.push(status);
    }
    if (search) {
      countSql += ` AND (c.name ILIKE $${cIdx} OR c.phone ILIKE $${cIdx} OR c.member_code ILIKE $${cIdx})`;
      countParams.push(`%${search}%`);
    }

    // PERF: Run list + count queries in PARALLEL (was sequential)
    const [result, countResult] = await Promise.all([
      query(sql, params),
      query(countSql, countParams),
    ]);

    res.json({
      members: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/members
 * Receptionist/Admin adds new member - status = 'pending' (until admin approves)
 */
const createMember = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      name, phone, age, gender, address, emergency_contact, medical_notes,
      height_cm, weight_kg, branch_id, profile_photo_url
    } = req.body;

    if (!name || !phone || !height_cm || !weight_kg) {
      return res.status(400).json({ error: 'Name, phone, height, and weight are required' });
    }

    // Determine branch
    let targetBranchId = branch_id || req.user.branch_id;
    if (req.user.role !== 'admin' && parseInt(targetBranchId) !== req.user.branch_id) {
      return res.status(403).json({ error: 'You can only add members to your branch' });
    }

    // Get branch code
    const branchResult = await client.query('SELECT code FROM branches WHERE branch_id = $1', [targetBranchId]);
    if (branchResult.rows.length === 0) return res.status(400).json({ error: 'Invalid branch' });
    const branchCode = branchResult.rows[0].code;

    // Generate next member code
    const seqResult = await client.query(
      'SELECT COUNT(*) FROM customers WHERE branch_id = $1',
      [targetBranchId]
    );
    const nextNum = parseInt(seqResult.rows[0].count) + 1;
    const memberCode = generateMemberCode(branchCode, nextNum);

    // Calculate BMI
    const bmi = calculateBMI(weight_kg, height_cm);

    const result = await client.query(
      `INSERT INTO customers (
         branch_id, member_code, name, phone, age, gender, address,
         emergency_contact, medical_notes, height_cm, initial_weight, initial_bmi,
         profile_photo_url, membership_status, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending', $14)
       RETURNING *`,
      [targetBranchId, memberCode, name, phone, age, gender, address,
       emergency_contact, medical_notes, height_cm, weight_kg, bmi, profile_photo_url, req.user.id]
    );

    const member = result.rows[0];

    // Add initial body metrics record
    await client.query(
      `INSERT INTO body_metrics (customer_id, branch_id, weight, height_cm, bmi, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [member.customer_id, targetBranchId, weight_kg, height_cm, bmi, req.user.id]
    );

    // Initialize streak
    await client.query(
      `INSERT INTO streaks (customer_id, branch_id) VALUES ($1, $2)`,
      [member.customer_id, targetBranchId]
    );

    await client.query('COMMIT');

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'CREATE_MEMBER',
      entityType: 'customer', entityId: member.customer_id, newValue: member,
      ipAddress: req.ip, branchId: targetBranchId
    });

    res.status(201).json({
      member: { ...member, bmi_category: getBMICategory(bmi) },
      message: 'Member added. Pending admin approval.'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * POST /api/members/:id/approve  (Admin only)
 */
const approveMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE customers SET membership_status = 'active', approved_by = $1, approved_at = NOW()
       WHERE customer_id = $2 AND membership_status = 'pending' RETURNING *`,
      [req.user.id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found or already approved' });
    }

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'APPROVE_MEMBER',
      entityType: 'customer', entityId: id, ipAddress: req.ip,
      branchId: result.rows[0].branch_id
    });

    res.json({ member: result.rows[0], message: 'Member approved successfully' });
  } catch (err) { next(err); }
};

/**
 * GET /api/members/:id
 */
const getMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT c.*, b.name AS branch_name, b.code AS branch_code,
              s.name AS trainer_name,
              (SELECT COUNT(*) FROM payments WHERE customer_id = c.customer_id) AS total_payments,
              (SELECT current_streak FROM streaks WHERE customer_id = c.customer_id) AS current_streak,
              (SELECT longest_streak FROM streaks WHERE customer_id = c.customer_id) AS longest_streak
       FROM customers c
       LEFT JOIN branches b ON c.branch_id = b.branch_id
       LEFT JOIN staff s ON c.assigned_trainer_id = s.staff_id
       WHERE c.customer_id = $1`,
      [id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Member not found' });

    const member = result.rows[0];

    // Branch isolation
    if (req.user.role !== 'admin' && member.branch_id !== req.user.branch_id) {
      return res.status(403).json({ error: 'Cannot access members from other branches' });
    }
    // Trainer can only see assigned members
    if (req.user.role === 'trainer' && member.assigned_trainer_id !== req.user.id) {
      return res.status(403).json({ error: 'Cannot access this member' });
    }
    // Customer can only see self
    if (req.user.role === 'customer' && member.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Cannot access other members' });
    }

    res.json({ member: { ...member, bmi_category: getBMICategory(member.initial_bmi) } });
  } catch (err) { next(err); }
};

/**
 * PUT /api/members/:id
 */
const updateMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    // SECURITY: Whitelist editable fields. Branch, code, status, etc. CANNOT be changed via this endpoint.
    const { name, age, address, emergency_contact, medical_notes, assigned_trainer_id } = req.body;

    const oldMember = await query('SELECT * FROM customers WHERE customer_id = $1', [id]);
    if (oldMember.rows.length === 0) return res.status(404).json({ error: 'Member not found' });

    if (req.user.role !== 'admin' && oldMember.rows[0].branch_id !== req.user.branch_id) {
      return res.status(403).json({ error: 'Cannot modify members from other branches' });
    }

    // SECURITY: Validate assigned_trainer_id is actually a trainer in the same branch
    if (assigned_trainer_id !== undefined && assigned_trainer_id !== null) {
      const trainerCheck = await query(
        `SELECT staff_id, role, branch_id FROM staff WHERE staff_id = $1 AND status = 'active'`,
        [assigned_trainer_id]
      );
      if (trainerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Trainer not found or inactive' });
      }
      if (trainerCheck.rows[0].role !== 'trainer') {
        return res.status(400).json({ error: 'Selected staff is not a trainer' });
      }
      if (trainerCheck.rows[0].branch_id !== oldMember.rows[0].branch_id) {
        return res.status(400).json({ error: 'Trainer must belong to the same branch as the member' });
      }
    }

    // Sanitize string lengths
    if (name && name.length > 100) return res.status(400).json({ error: 'Name too long (max 100)' });
    if (address && address.length > 500) return res.status(400).json({ error: 'Address too long (max 500)' });
    if (medical_notes && medical_notes.length > 2000) return res.status(400).json({ error: 'Medical notes too long (max 2000)' });

    const result = await query(
      `UPDATE customers SET
         name = COALESCE($1, name),
         age = COALESCE($2, age),
         address = COALESCE($3, address),
         emergency_contact = COALESCE($4, emergency_contact),
         medical_notes = COALESCE($5, medical_notes),
         assigned_trainer_id = COALESCE($6, assigned_trainer_id)
       WHERE customer_id = $7 RETURNING *`,
      [name, age, address, emergency_contact, medical_notes, assigned_trainer_id, id]
    );

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'UPDATE_MEMBER',
      entityType: 'customer', entityId: id, oldValue: oldMember.rows[0], newValue: result.rows[0],
      ipAddress: req.ip, branchId: result.rows[0].branch_id
    });

    res.json({ member: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * GET /api/members/pending  (Admin only)
 */
const listPendingMembers = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*, b.name AS branch_name, b.code AS branch_code,
              s.name AS added_by_name
       FROM customers c
       LEFT JOIN branches b ON c.branch_id = b.branch_id
       LEFT JOIN staff s ON c.created_by = s.staff_id
       WHERE c.membership_status = 'pending'
       ORDER BY c.created_at ASC`
    );
    res.json({ pending: result.rows });
  } catch (err) { next(err); }
};

module.exports = { listMembers, createMember, approveMember, getMember, updateMember, listPendingMembers };
