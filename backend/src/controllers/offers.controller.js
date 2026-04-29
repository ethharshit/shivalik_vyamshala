const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/offers/active  (anyone authenticated)
 * Returns currently active offers for the user's branch (or all branches for admin)
 */
const listActiveOffers = async (req, res, next) => {
  try {
    let sql = `
      SELECT o.*, b.name AS branch_name
      FROM offers o
      LEFT JOIN branches b ON o.branch_id = b.branch_id
      WHERE o.is_active = TRUE
        AND CURRENT_DATE BETWEEN o.valid_from AND o.valid_till
    `;
    const params = [];

    // Branch filtering
    if (req.user.role !== 'admin') {
      sql += ' AND (o.branch_id = $1 OR o.branch_id IS NULL)';
      params.push(req.user.branch_id);
    }

    sql += ' ORDER BY o.valid_till ASC';
    const result = await query(sql, params);
    res.json({ offers: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/offers (admin: all offers; others: their branch only)
 */
const listOffers = async (req, res, next) => {
  try {
    let sql = `
      SELECT o.*, b.name AS branch_name, s.name AS created_by_name
      FROM offers o
      LEFT JOIN branches b ON o.branch_id = b.branch_id
      LEFT JOIN staff s ON o.created_by = s.staff_id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role !== 'admin') {
      sql += ' AND (o.branch_id = $1 OR o.branch_id IS NULL)';
      params.push(req.user.branch_id);
    }
    sql += ' ORDER BY o.created_at DESC';

    const result = await query(sql, params);
    res.json({ offers: result.rows });
  } catch (err) { next(err); }
};

/**
 * POST /api/offers (admin only)
 */
const createOffer = async (req, res, next) => {
  try {
    const {
      branch_id, title, description, offer_type,
      discount_value, applicable_plans, valid_from, valid_till,
      show_to, festival_tag, banner_image_url
    } = req.body;

    if (!title || !offer_type || !valid_from || !valid_till) {
      return res.status(400).json({ error: 'title, offer_type, valid_from, valid_till are required' });
    }

    const result = await query(
      `INSERT INTO offers (
         branch_id, title, description, offer_type, discount_value,
         applicable_plans, valid_from, valid_till, show_to,
         festival_tag, banner_image_url, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        branch_id || null, title, description, offer_type, discount_value || null,
        applicable_plans ? JSON.stringify(applicable_plans) : null,
        valid_from, valid_till, show_to || 'all',
        festival_tag, banner_image_url, req.user.id
      ]
    );

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'CREATE_OFFER',
      entityType: 'offer', entityId: result.rows[0].offer_id,
      newValue: result.rows[0], ipAddress: req.ip
    });

    res.status(201).json({ offer: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/offers/:id (admin only)
 */
const updateOffer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title, description, discount_value, valid_from, valid_till,
      show_to, festival_tag, banner_image_url, is_active
    } = req.body;

    const result = await query(
      `UPDATE offers SET
         title = COALESCE($1, title),
         description = COALESCE($2, description),
         discount_value = COALESCE($3, discount_value),
         valid_from = COALESCE($4, valid_from),
         valid_till = COALESCE($5, valid_till),
         show_to = COALESCE($6, show_to),
         festival_tag = COALESCE($7, festival_tag),
         banner_image_url = COALESCE($8, banner_image_url),
         is_active = COALESCE($9, is_active)
       WHERE offer_id = $10 RETURNING *`,
      [title, description, discount_value, valid_from, valid_till, show_to, festival_tag, banner_image_url, is_active, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Offer not found' });

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'UPDATE_OFFER',
      entityType: 'offer', entityId: id, newValue: result.rows[0], ipAddress: req.ip
    });

    res.json({ offer: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/offers/:id (admin only) - soft delete (sets is_active=false)
 */
const deactivateOffer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE offers SET is_active = FALSE WHERE offer_id = $1 RETURNING *`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Offer not found' });

    await logAction({
      actorId: req.user.id, actorType: 'staff', action: 'DEACTIVATE_OFFER',
      entityType: 'offer', entityId: id, ipAddress: req.ip
    });

    res.json({ message: 'Offer deactivated' });
  } catch (err) { next(err); }
};

module.exports = { listActiveOffers, listOffers, createOffer, updateOffer, deactivateOffer };
