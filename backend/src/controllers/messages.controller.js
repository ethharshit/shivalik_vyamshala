const { query } = require('../config/database');
const { logAction } = require('../services/audit');

/**
 * POST /api/messages
 * Trainer/Admin/Manager sends motivational message to a customer or branch-wide
 * Body: { customer_id?, branch_id?, message, type }
 */
const sendMessage = async (req, res, next) => {
  try {
    const { customer_id, branch_id, message, type = 'personal' } = req.body;

    if (!message || message.trim().length < 2) {
      return res.status(400).json({ error: 'Message text required' });
    }

    if (type === 'personal' && !customer_id) {
      return res.status(400).json({ error: 'customer_id required for personal message' });
    }
    if (type === 'branch_wide' && !branch_id) {
      return res.status(400).json({ error: 'branch_id required for branch-wide message' });
    }

    if (type === 'personal') {
      // Verify trainer has access to this customer
      if (req.user.role === 'trainer') {
        const cust = await query('SELECT assigned_trainer_id FROM customers WHERE customer_id = $1', [customer_id]);
        if (cust.rows.length === 0 || cust.rows[0].assigned_trainer_id !== req.user.id) {
          return res.status(403).json({ error: 'You can only message your assigned members' });
        }
      }

      const result = await query(
        `INSERT INTO motivational_messages (customer_id, branch_id, sent_by_type, sent_by_id, message, type)
         VALUES ($1, (SELECT branch_id FROM customers WHERE customer_id = $1), $2, $3, $4, 'personal') RETURNING *`,
        [customer_id, req.user.role, req.user.id, message]
      );

      await logAction({
        actorId: req.user.id, actorType: 'staff', action: 'SEND_MESSAGE',
        entityType: 'motivational_message', entityId: result.rows[0].id,
        ipAddress: req.ip
      });

      return res.status(201).json({ message: result.rows[0] });
    } else {
      // Branch-wide: insert one row per active member
      const customers = await query(
        `SELECT customer_id FROM customers WHERE branch_id = $1 AND membership_status = 'active'`,
        [branch_id]
      );

      const inserted = [];
      for (const c of customers.rows) {
        const r = await query(
          `INSERT INTO motivational_messages (customer_id, branch_id, sent_by_type, sent_by_id, message, type)
           VALUES ($1, $2, $3, $4, $5, 'branch_wide') RETURNING *`,
          [c.customer_id, branch_id, req.user.role, req.user.id, message]
        );
        inserted.push(r.rows[0]);
      }

      return res.status(201).json({
        sent_to: customers.rows.length,
        message: `Sent to ${customers.rows.length} active members`
      });
    }
  } catch (err) { next(err); }
};

/**
 * GET /api/messages?customer_id=...
 */
const listMessages = async (req, res, next) => {
  try {
    const customerId = req.query.customer_id || (req.user.role === 'customer' ? req.user.id : null);
    if (!customerId) return res.status(400).json({ error: 'customer_id required' });

    if (req.user.role === 'customer' && parseInt(customerId) !== req.user.id) {
      return res.status(403).json({ error: 'Cannot access other members\' messages' });
    }

    const result = await query(
      `SELECT m.*,
              CASE WHEN m.sent_by_type = 'system' THEN 'Shivalik Vyamshala'
                   ELSE s.name END AS sender_name
       FROM motivational_messages m
       LEFT JOIN staff s ON m.sent_by_id = s.staff_id AND m.sent_by_type != 'system'
       WHERE m.customer_id = $1
       ORDER BY m.sent_at DESC LIMIT 50`,
      [customerId]
    );

    res.json({ messages: result.rows });
  } catch (err) { next(err); }
};

/**
 * PUT /api/messages/:id/read
 */
const markRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query('UPDATE motivational_messages SET is_read = TRUE WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) { next(err); }
};

/**
 * GET /api/messages/unread-count
 */
const unreadCount = async (req, res, next) => {
  try {
    const customerId = req.user.role === 'customer' ? req.user.id : req.query.customer_id;
    if (!customerId) return res.json({ count: 0 });
    const result = await query(
      `SELECT COUNT(*) FROM motivational_messages WHERE customer_id = $1 AND is_read = FALSE`,
      [customerId]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) { next(err); }
};

module.exports = { sendMessage, listMessages, markRead, unreadCount };
