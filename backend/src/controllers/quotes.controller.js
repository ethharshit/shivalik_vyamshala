const { query } = require('../config/database');
const cache = require('../utils/cache');

/**
 * GET /api/quotes/today
 * Returns today's quote.
 *  1. Check quote_overrides for today's date — if pinned, return that one.
 *  2. Otherwise fall back to deterministic rotation by day of year.
 *
 * Cache for 5 minutes (so admin changes propagate quickly).
 */
const quoteOfDay = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    const quote = await cache.getOrSet(`quote:today:${today}`, 5 * 60 * 1000, async () => {
      // 1. Check for an override
      const override = await query(
        `SELECT q.quote_id, q.text, q.text_hindi, q.category
         FROM quote_overrides o
         JOIN quotes_library q ON o.quote_id = q.quote_id
         WHERE o.quote_date = $1 AND q.is_active = TRUE`,
        [today]
      );
      if (override.rows.length > 0) {
        return { ...override.rows[0], is_pinned: true };
      }

      // 2. Deterministic rotation
      const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
      const all = await query('SELECT quote_id, text, text_hindi, category FROM quotes_library WHERE is_active = TRUE ORDER BY quote_id');
      if (all.rows.length === 0) return null;
      return { ...all.rows[dayOfYear % all.rows.length], is_pinned: false };
    });

    if (!quote) return res.json({ quote: null });
    res.json({ quote });
  } catch (err) { next(err); }
};

/**
 * GET /api/quotes
 * List all quotes (admin) with pinned indicator
 */
const listQuotes = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const result = await query(
      `SELECT q.*,
              (SELECT EXISTS (SELECT 1 FROM quote_overrides o WHERE o.quote_id = q.quote_id AND o.quote_date = $1)) AS is_pinned_today
       FROM quotes_library q
       ORDER BY q.quote_id DESC`,
      [today]
    );

    // Also fetch the currently pinned override (if any) for the UI
    const pinned = await query(
      `SELECT o.*, q.text AS quote_text
       FROM quote_overrides o
       JOIN quotes_library q ON o.quote_id = q.quote_id
       WHERE o.quote_date = $1`,
      [today]
    );

    res.json({
      quotes: result.rows,
      pinned_today: pinned.rows[0] || null,
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/quotes (admin)
 */
const createQuote = async (req, res, next) => {
  try {
    const { text, text_hindi, category } = req.body;
    if (!text) return res.status(400).json({ error: 'text required' });
    const result = await query(
      `INSERT INTO quotes_library (text, text_hindi, category) VALUES ($1, $2, $3) RETURNING *`,
      [text, text_hindi, category]
    );
    cache.invalidate();
    res.status(201).json({ quote: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/quotes/:id
 */
const updateQuote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text, text_hindi, category, is_active } = req.body;
    const result = await query(
      `UPDATE quotes_library SET
         text       = COALESCE($1, text),
         text_hindi = COALESCE($2, text_hindi),
         category   = COALESCE($3, category),
         is_active  = COALESCE($4, is_active)
       WHERE quote_id = $5 RETURNING *`,
      [text, text_hindi, category, is_active, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Quote not found' });
    cache.invalidate();
    res.json({ quote: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/quotes/:id (soft delete)
 */
const deleteQuote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE quotes_library SET is_active = FALSE WHERE quote_id = $1 RETURNING *`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Quote not found' });
    cache.invalidate();
    res.json({ message: 'Quote deactivated', quote: result.rows[0] });
  } catch (err) { next(err); }
};

/**
 * POST /api/quotes/:id/pin
 * Pin this quote as today's quote (or another date).
 * Body: { date?: 'YYYY-MM-DD' (defaults to today), note?: string }
 */
const pinQuote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, note } = req.body || {};
    const targetDate = date || new Date().toISOString().slice(0, 10);

    // Make sure quote exists and is active
    const q = await query(
      `SELECT quote_id FROM quotes_library WHERE quote_id = $1 AND is_active = TRUE`,
      [id]
    );
    if (q.rows.length === 0) return res.status(404).json({ error: 'Quote not found or inactive' });

    // Upsert
    const result = await query(
      `INSERT INTO quote_overrides (quote_date, quote_id, pinned_by, note)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (quote_date)
       DO UPDATE SET quote_id = EXCLUDED.quote_id,
                     pinned_by = EXCLUDED.pinned_by,
                     pinned_at = CURRENT_TIMESTAMP,
                     note = EXCLUDED.note
       RETURNING *`,
      [targetDate, id, req.user?.id || null, note || null]
    );
    cache.invalidate();
    res.json({ override: result.rows[0], message: `Quote pinned for ${targetDate}` });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/quotes/pin/:date?
 * Remove pin for given date (defaults to today).
 */
const unpinQuote = async (req, res, next) => {
  try {
    const date = req.params.date || new Date().toISOString().slice(0, 10);
    const result = await query(
      `DELETE FROM quote_overrides WHERE quote_date = $1 RETURNING *`,
      [date]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'No pinned quote for that date' });
    cache.invalidate();
    res.json({ message: `Pin removed for ${date}` });
  } catch (err) { next(err); }
};

/**
 * GET /api/quotes/pin/upcoming
 * Lists future pinned quotes so admin can see what's scheduled.
 */
const listUpcomingPins = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT o.*, q.text AS quote_text, q.text_hindi, q.category, s.name AS pinned_by_name
       FROM quote_overrides o
       JOIN quotes_library q ON o.quote_id = q.quote_id
       LEFT JOIN staff s ON o.pinned_by = s.staff_id
       WHERE o.quote_date >= CURRENT_DATE
       ORDER BY o.quote_date ASC
       LIMIT 30`
    );
    res.json({ pins: result.rows });
  } catch (err) { next(err); }
};

module.exports = {
  quoteOfDay,
  listQuotes,
  createQuote,
  updateQuote,
  deleteQuote,
  pinQuote,
  unpinQuote,
  listUpcomingPins,
};
