const { query } = require('../config/database');
const cache = require('../utils/cache');

/**
 * GET /api/quotes/today
 * Returns a deterministic random quote based on today's date
 * (so all members see the same quote on the same day)
 *
 * PERF: Cached for 1 hour. Quotes barely change and the same one shows all day.
 */
const quoteOfDay = async (req, res, next) => {
  try {
    const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    const quote = await cache.getOrSet(`quote:day:${dayOfYear}`, 60 * 60 * 1000, async () => {
      const result = await query('SELECT quote_id, text, text_hindi, category FROM quotes_library WHERE is_active = TRUE');
      if (result.rows.length === 0) return null;
      return result.rows[dayOfYear % result.rows.length];
    });

    if (!quote) return res.json({ quote: null });
    res.json({ quote });
  } catch (err) { next(err); }
};

/**
 * GET /api/quotes
 * List all quotes (admin)
 */
const listQuotes = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM quotes_library ORDER BY quote_id DESC');
    res.json({ quotes: result.rows });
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
    cache.invalidate(); // any quote of day cached entry could now point to wrong index
    res.status(201).json({ quote: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { quoteOfDay, listQuotes, createQuote };

const updateQuote = async (req, res, next) => {
  try {
    const { query } = require('../config/database');
    const { id } = req.params;
    const { text, text_hindi, category, is_active } = req.body;
    const result = await query(
      `UPDATE quotes_library SET
         text = COALESCE($1, text),
         text_hindi = COALESCE($2, text_hindi),
         category = COALESCE($3, category),
         is_active = COALESCE($4, is_active)
       WHERE quote_id = $5 RETURNING *`,
      [text, text_hindi, category, is_active, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Quote not found' });
    cache.invalidate();
    res.json({ quote: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports.updateQuote = updateQuote;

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

module.exports.deleteQuote = deleteQuote;
