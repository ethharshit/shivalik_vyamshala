const { query, pool } = require('../config/database');
const { logAction } = require('../services/audit');
const { computeNewStreak } = require('../utils/helpers');

/**
 * POST /api/attendance/checkin
 * Marks today's attendance, updates streak, auto-resets if days were missed,
 * triggers motivational message on milestones
 */
const checkIn = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { customer_id } = req.body;
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });

    // Already checked in today?
    const today = await client.query(
      `SELECT * FROM attendance WHERE customer_id = $1 AND DATE(check_in) = CURRENT_DATE`,
      [customer_id]
    );

    if (today.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Already checked in today', attendance: today.rows[0] });
    }

    const cust = await client.query('SELECT branch_id, name FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const branchId = cust.rows[0].branch_id;

    // Insert attendance
    const att = await client.query(
      `INSERT INTO attendance (customer_id, branch_id, marked_by) VALUES ($1, $2, $3) RETURNING *`,
      [customer_id, branchId, req.user.role === 'customer' ? 'self' : 'receptionist']
    );

    // Update streak with Sunday-aware logic
    // SUNDAY = gym off-day. Streak doesn't break Sat → Mon (Sunday is auto-skipped).
    // Sunday check-in: recorded but streak unchanged.
    const todayDate = new Date();
    const isSundayToday = todayDate.getDay() === 0;

    const streakResult = await client.query('SELECT * FROM streaks WHERE customer_id = $1', [customer_id]);
    let streakData;
    let streakBroken = false;
    let previousStreak = 0;

    if (streakResult.rows.length === 0) {
      const initial = isSundayToday ? 0 : 1;
      const newStreak = await client.query(
        `INSERT INTO streaks (customer_id, branch_id, current_streak, longest_streak, last_checkin_date)
         VALUES ($1, $2, $3, $3, CURRENT_DATE) RETURNING *`,
        [customer_id, branchId, initial]
      );
      streakData = newStreak.rows[0];
    } else {
      const streak = streakResult.rows[0];
      previousStreak = streak.current_streak;

      const newCurrent = computeNewStreak({
        lastCheckinDate: streak.last_checkin_date,
        currentStreak: streak.current_streak,
        today: todayDate
      });

      // Streak broken? (only count as broken if it was meaningful, and we actually reset)
      if (newCurrent === 1 && previousStreak > 1 && !isSundayToday) {
        streakBroken = true;
      }

      const newLongest = Math.max(streak.longest_streak, newCurrent);

      const updated = await client.query(
        `UPDATE streaks SET current_streak = $1, longest_streak = $2, last_checkin_date = CURRENT_DATE, updated_at = NOW()
         WHERE customer_id = $3 RETURNING *`,
        [newCurrent, newLongest, customer_id]
      );
      streakData = updated.rows[0];
    }

    // Check for new badge
    const badgeCheck = await client.query(
      `SELECT b.* FROM badges b
       WHERE b.streak_required <= $1
       AND NOT EXISTS (SELECT 1 FROM customer_badges cb WHERE cb.customer_id = $2 AND cb.badge_id = b.badge_id)
       ORDER BY b.streak_required DESC`,
      [streakData.current_streak, customer_id]
    );

    let newBadge = null;
    if (badgeCheck.rows.length > 0) {
      newBadge = badgeCheck.rows[0];
      await client.query(
        `INSERT INTO customer_badges (customer_id, badge_id) VALUES ($1, $2)`,
        [customer_id, newBadge.badge_id]
      );

      // Auto-trigger motivational message for milestone
      await client.query(
        `INSERT INTO motivational_messages (customer_id, branch_id, sent_by_type, message, type)
         VALUES ($1, $2, 'system', $3, 'auto_trigger')`,
        [customer_id, branchId, `🎉 Congratulations ${cust.rows[0].name}! You've earned the "${newBadge.name}" badge! ${newBadge.description}`]
      );
    }

    // Personal best alert
    let personalBest = false;
    if (streakData.current_streak === streakData.longest_streak && streakData.current_streak > 1 && streakData.current_streak > previousStreak) {
      if (streakData.current_streak > 5) {  // only celebrate after 5+ days
        personalBest = true;
        await client.query(
          `INSERT INTO motivational_messages (customer_id, branch_id, sent_by_type, message, type)
           VALUES ($1, $2, 'system', $3, 'auto_trigger')`,
          [customer_id, branchId, `🏆 New Personal Best! ${streakData.current_streak} days streak — you're crushing it!`]
        );
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      attendance: att.rows[0],
      streak: streakData,
      newBadge,
      personalBest,
      streakBroken,
      previousStreak,
      isSundayToday,
      message: isSundayToday
        ? `🛌 Sunday rest day check-in recorded. Streak still ${streakData.current_streak} days! 🔥`
        : newBadge
          ? `🎉 New badge earned: ${newBadge.name}!`
          : streakBroken
            ? `Welcome back! Your previous streak of ${previousStreak} days has reset. Let's start fresh! 💪`
            : `🔥 Check-in successful! Streak: ${streakData.current_streak} days`
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * POST /api/attendance/use-freeze
 * Use a freeze pass to save your streak when you missed yesterday
 * Cost: 1 freeze pass; max 2 per month
 */
const useFreeze = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { customer_id } = req.body;
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });

    if (req.user.role === 'customer' && req.user.id !== parseInt(customer_id)) {
      return res.status(403).json({ error: 'Cannot use freeze for other members' });
    }

    const result = await client.query('SELECT * FROM streaks WHERE customer_id = $1 FOR UPDATE', [customer_id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'No streak record' });

    const streak = result.rows[0];

    if (streak.freeze_passes_remaining <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No freeze passes remaining this month. Resets on the 1st!' });
    }

    if (!streak.last_checkin_date) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No active streak to save' });
    }

    const lastDate = new Date(streak.last_checkin_date);
    const today = new Date();
    lastDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You already checked in today — no need to freeze' });
    }

    if (diffDays === 1) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Your streak isn\'t broken yet — just check in!' });
    }

    if (diffDays > 3) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Too many days missed (max 3 for freeze pass). Streak will reset.' });
    }

    // Apply freeze: bump last_checkin_date to yesterday so today's checkin works
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const updated = await client.query(
      `UPDATE streaks SET
         freeze_passes_remaining = freeze_passes_remaining - 1,
         last_checkin_date = $1::date,
         updated_at = NOW()
       WHERE customer_id = $2 RETURNING *`,
      [yesterday.toISOString().split('T')[0], customer_id]
    );

    await logAction({
      actorId: req.user.id, actorType: req.user.role === 'customer' ? 'customer' : 'staff',
      action: 'USE_FREEZE_PASS', entityType: 'streak', entityId: streak.streak_id,
      ipAddress: req.ip
    });

    await client.query('COMMIT');

    res.json({
      success: true,
      message: `❄️ Freeze pass used! Your ${streak.current_streak}-day streak is safe. Check in today to continue!`,
      streak: updated.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * GET /api/streaks/:customer_id/calendar?month=YYYY-MM
 * Get a monthly heatmap of check-ins
 */
const getCalendar = async (req, res, next) => {
  try {
    const { customer_id } = req.params;
    const month = req.query.month || new Date().toISOString().slice(0, 7); // YYYY-MM
    const startDate = `${month}-01`;
    const endDate = new Date(`${month}-01`);
    endDate.setMonth(endDate.getMonth() + 1);
    const endStr = endDate.toISOString().split('T')[0];

    const result = await query(
      `SELECT DATE(check_in) AS date, COUNT(*) AS count
       FROM attendance WHERE customer_id = $1 AND check_in >= $2 AND check_in < $3
       GROUP BY DATE(check_in) ORDER BY date`,
      [customer_id, startDate, endStr]
    );

    // Build full month with check-in dates
    const checkinDates = new Set(result.rows.map(r => new Date(r.date).toISOString().split('T')[0]));
    const days = [];
    const monthStart = new Date(`${month}-01`);
    const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), d);
      const dateStr = date.toISOString().split('T')[0];
      days.push({
        date: dateStr,
        day: d,
        weekday: date.getDay(), // 0=Sunday
        checked_in: checkinDates.has(dateStr),
        is_today: dateStr === new Date().toISOString().split('T')[0],
        is_future: date > new Date()
      });
    }

    const totalCheckIns = result.rows.length;
    res.json({
      month,
      days,
      stats: {
        total_checkins: totalCheckIns,
        days_in_month: daysInMonth,
        attendance_rate: Math.round((totalCheckIns / daysInMonth) * 100)
      }
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/streaks/:customer_id/stats
 * Personal stats: total checkins ever, current rank, etc.
 */
const getStats = async (req, res, next) => {
  try {
    const { customer_id } = req.params;

    const cust = await query('SELECT * FROM customers WHERE customer_id = $1', [customer_id]);
    if (cust.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    const customer = cust.rows[0];

    if (req.user.role === 'customer' && req.user.id !== parseInt(customer_id)) {
      return res.status(403).json({ error: 'Cannot access other members\' stats' });
    }

    // Total check-ins
    const totalCheckins = await query(
      'SELECT COUNT(*) FROM attendance WHERE customer_id = $1', [customer_id]
    );

    // This month check-ins
    const monthCheckins = await query(
      `SELECT COUNT(*) FROM attendance WHERE customer_id = $1 AND DATE_TRUNC('month', check_in) = DATE_TRUNC('month', CURRENT_DATE)`,
      [customer_id]
    );

    // This week check-ins
    const weekCheckins = await query(
      `SELECT COUNT(*) FROM attendance WHERE customer_id = $1 AND check_in >= NOW() - INTERVAL '7 days'`,
      [customer_id]
    );

    // Streak data
    const streak = await query('SELECT * FROM streaks WHERE customer_id = $1', [customer_id]);

    // Member's rank in their branch (by current streak)
    const rankResult = await query(
      `SELECT COUNT(*) + 1 AS rank FROM streaks s
       JOIN customers c ON s.customer_id = c.customer_id
       WHERE c.branch_id = $1 AND c.membership_status = 'active'
       AND s.current_streak > (SELECT current_streak FROM streaks WHERE customer_id = $2)`,
      [customer.branch_id, customer_id]
    );

    // Total members in branch
    const totalInBranch = await query(
      `SELECT COUNT(*) FROM customers WHERE branch_id = $1 AND membership_status = 'active'`,
      [customer.branch_id]
    );

    // Member days (since admission)
    const admissionDate = new Date(customer.admission_date);
    const daysAsMember = Math.floor((new Date() - admissionDate) / (1000 * 60 * 60 * 24));

    res.json({
      stats: {
        current_streak: streak.rows[0]?.current_streak || 0,
        longest_streak: streak.rows[0]?.longest_streak || 0,
        freeze_passes_remaining: streak.rows[0]?.freeze_passes_remaining || 0,
        total_checkins: parseInt(totalCheckins.rows[0].count),
        this_month_checkins: parseInt(monthCheckins.rows[0].count),
        this_week_checkins: parseInt(weekCheckins.rows[0].count),
        rank_in_branch: parseInt(rankResult.rows[0].rank),
        total_members_in_branch: parseInt(totalInBranch.rows[0].count),
        days_as_member: daysAsMember,
        consistency_rate: daysAsMember > 0
          ? Math.round((parseInt(totalCheckins.rows[0].count) / daysAsMember) * 100)
          : 0
      }
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/attendance/:customer_id
 */
const getAttendance = async (req, res, next) => {
  try {
    const { customer_id } = req.params;
    const { from, to } = req.query;

    let sql = 'SELECT * FROM attendance WHERE customer_id = $1';
    const params = [customer_id];
    let idx = 2;
    if (from) { sql += ` AND check_in >= $${idx++}`; params.push(from); }
    if (to) { sql += ` AND check_in <= $${idx++}`; params.push(to); }
    sql += ' ORDER BY check_in DESC LIMIT 100';

    const result = await query(sql, params);
    res.json({ attendance: result.rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/streaks/:customer_id
 */
const getStreak = async (req, res, next) => {
  try {
    const { customer_id } = req.params;

    // Auto-reset freeze passes at start of each month
    await query(
      `UPDATE streaks SET freeze_passes_remaining = 2
       WHERE customer_id = $1
       AND DATE_TRUNC('month', updated_at) < DATE_TRUNC('month', CURRENT_DATE)
       AND freeze_passes_remaining < 2`,
      [customer_id]
    );

    const result = await query(
      `SELECT s.*,
        (SELECT json_agg(json_build_object('name', b.name, 'icon', b.icon, 'description', b.description, 'streak_required', b.streak_required, 'earned_at', cb.earned_at) ORDER BY b.streak_required ASC)
         FROM customer_badges cb JOIN badges b ON cb.badge_id = b.badge_id
         WHERE cb.customer_id = s.customer_id) AS badges,
        (SELECT json_agg(json_build_object('name', b.name, 'icon', b.icon, 'streak_required', b.streak_required) ORDER BY b.streak_required ASC)
         FROM badges b WHERE b.streak_required > s.current_streak) AS upcoming_badges
       FROM streaks s WHERE s.customer_id = $1`,
      [customer_id]
    );
    if (result.rows.length === 0) return res.json({ streak: null });

    // Days since last checkin (Sunday-aware: Sunday doesn't put streak at risk)
    const streak = result.rows[0];
    if (streak.last_checkin_date) {
      const last = new Date(streak.last_checkin_date);
      const today = new Date();
      last.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today - last) / (1000 * 60 * 60 * 24));
      streak.days_since_last_checkin = diffDays;
      streak.checked_in_today = diffDays === 0;

      // Streak at risk?
      // - If today is Sunday → never at risk (rest day)
      // - If today is Monday and last was Saturday (diff=2) → not at risk
      // - If diff === 1 → at risk (must check in today to keep streak)
      const todayDow = today.getDay();
      if (todayDow === 0) {
        streak.streak_at_risk = false;
      } else if (todayDow === 1 && diffDays === 2) {
        // Monday and last checkin was Saturday — not at risk yet (today is the day to act)
        streak.streak_at_risk = streak.current_streak > 0;
      } else {
        streak.streak_at_risk = diffDays === 1 && streak.current_streak > 0;
      }

      // Today is Sunday, customer hasn't checked in yet — flag it
      streak.is_sunday_today = todayDow === 0;
      // Yesterday was Sunday and they didn't check in — that's still fine
      streak.was_yesterday_sunday = todayDow === 1;
    } else {
      streak.checked_in_today = false;
      streak.streak_at_risk = false;
      streak.is_sunday_today = new Date().getDay() === 0;
    }

    res.json({ streak });
  } catch (err) { next(err); }
};

/**
 * GET /api/leaderboard?branch_id=...
 * Returns top members ranked by current streak
 */
const leaderboard = async (req, res, next) => {
  try {
    const branchId = req.query.branch_id || req.user.branch_id;
    const { limit = 20 } = req.query;

    const result = await query(
      `SELECT
         c.customer_id, c.name, c.member_code, c.profile_photo_url,
         s.current_streak, s.longest_streak,
         RANK() OVER (ORDER BY s.current_streak DESC, s.longest_streak DESC) AS rank
       FROM streaks s
       JOIN customers c ON s.customer_id = c.customer_id
       WHERE c.branch_id = $1 AND c.membership_status = 'active'
       ORDER BY s.current_streak DESC, s.longest_streak DESC LIMIT $2`,
      [branchId, limit]
    );

    res.json({ leaderboard: result.rows });
  } catch (err) { next(err); }
};

module.exports = { checkIn, useFreeze, getCalendar, getStats, getAttendance, getStreak, leaderboard };
