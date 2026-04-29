const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * GET /api/equipment
 */
const listEquipment = async (req, res, next) => {
  try {
    const { branch_id, status, category } = req.query;
    let sql = `SELECT e.*, b.name AS branch_name, s.name AS added_by_name
               FROM equipment e
               LEFT JOIN branches b ON e.branch_id = b.branch_id
               LEFT JOIN staff s ON e.added_by = s.staff_id
               WHERE 1=1`;
    const params = [];
    let idx = 1;

    if (req.user.role !== 'admin') {
      sql += ` AND e.branch_id = $${idx++}`;
      params.push(req.user.branch_id);
    } else if (branch_id) {
      sql += ` AND e.branch_id = $${idx++}`;
      params.push(branch_id);
    }
    if (status) { sql += ` AND e.status = $${idx++}`; params.push(status); }
    if (category) { sql += ` AND e.category = $${idx++}`; params.push(category); }

    sql += ' ORDER BY e.category, e.name';
    const result = await query(sql, params);

    // Stats
    const stats = result.rows.reduce((acc, e) => {
      acc.total++;
      acc[e.status] = (acc[e.status] || 0) + 1;
      return acc;
    }, { total: 0, working: 0, maintenance: 0, broken: 0, retired: 0 });

    res.json({ equipment: result.rows, stats });
  } catch (err) { next(err); }
};

/**
 * POST /api/equipment
 */
const createEquipment = async (req, res, next) => {
  try {
    const { branch_id, name, category, serial_number, purchase_date, purchase_price, status, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });

    const result = await query(
      `INSERT INTO equipment (branch_id, name, category, serial_number, purchase_date, purchase_price, status, notes, added_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [branch_id || req.user.branch_id, name, category || null, serial_number || null,
       purchase_date || null, purchase_price || null, status || 'working', notes || null, req.user.id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'CREATE_EQUIPMENT', entityType: 'equipment', entityId: result.rows[0].equipment_id, newValue: result.rows[0], ipAddress: req.ip });
    res.status(201).json({ equipment: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/equipment/:id
 */
const updateEquipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, category, status, last_serviced, next_service, notes } = req.body;

    const oldResult = await query('SELECT * FROM equipment WHERE equipment_id = $1', [id]);
    if (oldResult.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });

    const result = await query(
      `UPDATE equipment SET
         name = COALESCE($1, name),
         category = COALESCE($2, category),
         status = COALESCE($3, status),
         last_serviced = COALESCE($4, last_serviced),
         next_service = COALESCE($5, next_service),
         notes = COALESCE($6, notes)
       WHERE equipment_id = $7 RETURNING *`,
      [name, category, status, last_serviced, next_service, notes, id]
    );

    await logAction({ actorId: req.user.id, actorType: 'staff', action: 'UPDATE_EQUIPMENT', entityType: 'equipment', entityId: id, oldValue: oldResult.rows[0], newValue: result.rows[0], ipAddress: req.ip });
    res.json({ equipment: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * POST /api/equipment/:id/maintenance - Log maintenance event
 */
const logMaintenance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, description, cost, performed_by, service_date } = req.body;

    const result = await query(
      `INSERT INTO equipment_maintenance (equipment_id, type, description, cost, performed_by, logged_by, service_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [id, type || 'routine', description || null, cost || null, performed_by || null, req.user.id, service_date || new Date()]
    );

    // Update last_serviced on equipment
    await query('UPDATE equipment SET last_serviced = $1, status = $2 WHERE equipment_id = $3',
      [service_date || new Date(), 'working', id]);

    res.status(201).json({ maintenance: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * GET /api/equipment/:id/maintenance - History
 */
const maintenanceHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT m.*, s.name AS logged_by_name FROM equipment_maintenance m
       LEFT JOIN staff s ON m.logged_by = s.staff_id
       WHERE m.equipment_id = $1 ORDER BY m.service_date DESC`,
      [id]
    );
    res.json({ history: result.rows });
  } catch (err) { next(err); }
};

module.exports = { listEquipment, createEquipment, updateEquipment, logMaintenance, maintenanceHistory };
