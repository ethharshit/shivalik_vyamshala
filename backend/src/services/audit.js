const { query } = require('../config/database');

/**
 * Log an action to audit trail
 */
const logAction = async ({ actorId, actorType, action, entityType, entityId, oldValue, newValue, ipAddress, branchId }) => {
  try {
    await query(
      `INSERT INTO audit_log (actor_id, actor_type, action, entity_type, entity_id, old_value, new_value, ip_address, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [actorId, actorType, action, entityType, entityId, oldValue ? JSON.stringify(oldValue) : null, newValue ? JSON.stringify(newValue) : null, ipAddress, branchId]
    );
  } catch (err) {
    console.error('Audit log failed:', err);
    // Don't throw - audit failure shouldn't break the main flow
  }
};

module.exports = { logAction };
