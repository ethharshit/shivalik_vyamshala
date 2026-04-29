const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/announcements/active
 * Get active announcements visible to current user
 */
const listActive = async (req, res, next) => {
  try {
    let audienceFilter = '';
    if (req.user.role === 'customer') audienceFilter = `AND audience IN ('all', 'customers')`;
    else audienceFilter = `AND audience IN ('all', 'staff')`;

    let sql = `SELECT a.*, b.name AS branch_name, s.name AS posted_by_name
               FROM announcements a
               LEFT JOIN branches b ON a.branch_id = b.branch_id
               LEFT JOIN staff s ON a.created_by = s.staff_id
               WHERE (a.valid_till IS NULL OR a.valid_till >= NOW())
                 AND a.valid_from <= NOW()
                 ${audienceFilter}`;
    const params = [];
    let idx = 1;

    // Branch filter — show branch's announcements + global ones
    sql += ` AND (a.branch_id = $${idx++} OR a.branch_id IS NULL)`;
    params.push(req.user.branch_id);

    sql += ' ORDER BY a.is_pinned DESC, a.created_at DESC';
    const result = await query(sql, params);
    res.json({ announcements: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/announcements - All announcements (admin/manager view)
 */
const listAll = async (req, res, next) => {
  try {
    let sql = `SELECT a.*, b.name AS branch_name, s.name AS posted_by_name
               FROM announcements a
               LEFT JOIN branches b ON a.branch_id = b.branch_id
               LEFT JOIN staff s ON a.created_by = s.staff_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND (a.branch_id = $${idx++} OR a.branch_id IS NULL)`;
      params.push(req.user.branch_id);
    }

    sql += ' ORDER BY a.created_at DESC LIMIT 200';
    const result = await query(sql, params);
    res.json({ announcements: result.rows });
  } catch (err) { next(err); }
};

/**
 * POST /api/announcements - Post new announcement
 */
const createAnnouncement = async (req, res, next) => {
  try {
    const { title, body, type, audience, branch_id, valid_till, is_pinned } = req.body;
    if (!title || !body) return res.status(400).json({ error: 'Title and body required' });

    // Manager can only post to their branch
    let targetBranch = branch_id;
    if (req.user.role === 'manager') {
      targetBranch = req.user.branch_id;
    }

    const result = await query(
      `INSERT INTO announcements (branch_id, title, body, type, audience, valid_till, is_pinned, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [targetBranch || null, title, body, type || 'general', audience || 'all',
       valid_till || null, is_pinned || false, req.user.id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_ANNOUNCEMENT', entityType: 'announcement', entityId: result.rows[0].announcement_id, newValue: result.rows[0], ipAddress: req.ip });

    res.status(201).json({
      announcement: result.rows[0],
      message: 'Announcement posted successfully'
    });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/announcements/:id
 */
const deleteAnnouncement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM announcements WHERE announcement_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Announcement removed' });
  } catch (err) { next(err); }
};

module.exports = { listActive, listAll, createAnnouncement, deleteAnnouncement };
