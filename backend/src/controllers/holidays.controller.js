const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/holidays - List holidays (current year + filters)
 */
const listHolidays = async (req, res, next) => {
  try {
    const { branch_id, from, to } = req.query;
    let sql = `SELECT h.*, b.name AS branch_name, s.name AS created_by_name
               FROM holidays h
               LEFT JOIN branches b ON h.branch_id = b.branch_id
               LEFT JOIN staff s ON h.created_by = s.staff_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin' && req.user.role !== 'customer') {
      sql += ` AND (h.branch_id = $${idx} OR h.branch_id IS NULL)`;
      params.push(req.user.branch_id);
      idx++;
    } else if (branch_id) {
      sql += ` AND (h.branch_id = $${idx} OR h.branch_id IS NULL)`;
      params.push(branch_id);
      idx++;
    } else if (req.user.role === 'customer') {
      sql += ` AND (h.branch_id = $${idx} OR h.branch_id IS NULL)`;
      params.push(req.user.branch_id);
      idx++;
    }

    if (from) { sql += ` AND h.date >= $${idx++}`; params.push(from); }
    if (to) { sql += ` AND h.date <= $${idx++}`; params.push(to); }

    sql += ' ORDER BY h.date ASC';
    const result = await query(sql, params);
    res.json({ holidays: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/holidays/upcoming - Next 30 days
 */
const upcomingHolidays = async (req, res, next) => {
  try {
    let sql = `SELECT h.*, b.name AS branch_name FROM holidays h
               LEFT JOIN branches b ON h.branch_id = b.branch_id
               WHERE h.date >= CURRENT_DATE AND h.date <= CURRENT_DATE + INTERVAL '30 days'`;
    const params = [];

    if (req.user.role !== 'admin') {
      sql += ' AND (h.branch_id = $1 OR h.branch_id IS NULL)';
      params.push(req.user.branch_id);
    }
    sql += ' ORDER BY h.date ASC';

    const result = await query(sql, params);
    res.json({ upcoming: result.rows });
  } catch (err) { next(err); }
};

/**
 * POST /api/holidays - Create (admin only)
 */
const createHoliday = async (req, res, next) => {
  try {
    const { date, name, description, branch_id, type, notify_members } = req.body;
    if (!date || !name) return res.status(400).json({ error: 'date and name required' });

    const result = await query(
      `INSERT INTO holidays (date, name, description, branch_id, type, notify_members, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [date, name, description || null, branch_id || null, type || 'closed', notify_members !== false, req.user.id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_HOLIDAY', entityType: 'holiday', entityId: result.rows[0].holiday_id, newValue: result.rows[0], ipAddress: req.ip });
    res.status(201).json({ holiday: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/holidays/:id (admin only)
 */
const deleteHoliday = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM holidays WHERE holiday_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Holiday not found' });
    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'DELETE_HOLIDAY', entityType: 'holiday', entityId: id, ipAddress: req.ip });
    res.json({ message: 'Holiday removed' });
  } catch (err) { next(err); }
};

module.exports = { listHolidays, upcomingHolidays, createHoliday, deleteHoliday };
