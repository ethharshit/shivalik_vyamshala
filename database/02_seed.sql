-- ============================================================================
-- SHIVALIK VYAMSHALA - Seed Data
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BRANCHES
-- ----------------------------------------------------------------------------
INSERT INTO branches (name, code, city, address, phone, status) VALUES
    ('Karasan (Main)', 'KRS', 'Ambala', 'Karasan, Ambala, Haryana', '+919999999991', 'active'),
    ('Shahzadpur', 'SZP', 'Ambala', 'Shahzadpur, Ambala, Haryana', '+919999999992', 'active'),
    ('Pathreri', 'PTR', 'Ambala', 'Pathreri, Ambala, Haryana', '+919999999993', 'active');

-- ----------------------------------------------------------------------------
-- DEFAULT ADMIN
-- Phone: 9999999999  |  Default OTP for testing: 123456
-- ----------------------------------------------------------------------------
INSERT INTO staff (branch_id, name, phone, email, role, status) VALUES
    (1, 'Admin', '9999999999', 'admin@shivalikvyamshala.com', 'admin', 'active'),
    (1, 'Karasan Manager', '9000000001', 'karasan.manager@svg.com', 'manager', 'active'),
    (1, 'Karasan Reception', '9000000002', 'karasan.reception@svg.com', 'receptionist', 'active'),
    (1, 'Karasan Trainer 1', '9000000003', 'trainer1@svg.com', 'trainer', 'active');

-- ----------------------------------------------------------------------------
-- PRICING PLANS (defaults - admin can edit)
-- ----------------------------------------------------------------------------
INSERT INTO pricing_plans (branch_id, plan_type, plan_name, duration_days, price, is_active) VALUES
    -- Membership Plans (NULL branch_id = all branches)
    (NULL, 'membership', 'Monthly Plan', 30, 1200, TRUE),
    (NULL, 'membership', 'Quarterly Plan', 90, 3200, TRUE),
    (NULL, 'membership', 'Half Yearly Plan', 180, 5500, TRUE),
    (NULL, 'membership', 'Annual Plan', 365, 9999, TRUE),

    -- Admission Fee
    (NULL, 'admission', 'Admission Fee (One Time)', 0, 500, TRUE),

    -- Diet Chart
    (NULL, 'diet', 'Basic Diet Chart', 30, 300, TRUE),
    (NULL, 'diet', 'Custom Diet Chart', 30, 500, TRUE),

    -- Personal Trainer
    (NULL, 'pt', 'PT Per Session', 0, 200, TRUE),
    (NULL, 'pt', 'PT Monthly (12 sessions)', 30, 1800, TRUE),
    (NULL, 'pt', 'PT Monthly (20 sessions)', 30, 2800, TRUE),

    -- Locker
    (NULL, 'locker', 'Monthly Locker', 30, 150, TRUE),
    (NULL, 'locker', 'Quarterly Locker', 90, 400, TRUE),

    -- Classes
    (NULL, 'class', 'Yoga Class (Monthly)', 30, 800, TRUE),
    (NULL, 'class', 'Zumba Class (Monthly)', 30, 700, TRUE),
    (NULL, 'class', 'Aerobics Class (Monthly)', 30, 600, TRUE),

    -- Guest Pass
    (NULL, 'guest', 'Single Day Pass', 1, 100, TRUE),
    (NULL, 'guest', 'Weekly Pass', 7, 300, TRUE);

-- ----------------------------------------------------------------------------
-- BADGES (Streak Milestones)
-- ----------------------------------------------------------------------------
INSERT INTO badges (name, description, streak_required, icon) VALUES
    ('Beginner', 'Great start! 3 days strong!', 3, '🌱'),
    ('One Week Warrior', 'One full week! Building a habit!', 7, '⚡'),
    ('On Fire', '15 days! Nothing can stop you now!', 15, '🔥'),
    ('Monthly Champion', 'Full month complete! Legendary!', 30, '💪'),
    ('Consistency King', '2 months straight!', 60, '🥈'),
    ('Iron Discipline', '90 days! You are the gym now!', 90, '🥇'),
    ('Hall of Fame', '6 months! Legendary status!', 180, '👑');

-- ----------------------------------------------------------------------------
-- MOTIVATIONAL QUOTES LIBRARY
-- ----------------------------------------------------------------------------
INSERT INTO quotes_library (text, text_hindi, category) VALUES
    ('The body achieves what the mind believes.', 'शरीर वही हासिल करता है जो मन मानता है।', 'mindset'),
    ('Push yourself, because no one else is going to do it for you.', 'खुद को आगे बढ़ाओ, कोई और तुम्हारे लिए नहीं करेगा।', 'mindset'),
    ('Sweat is just fat crying.', 'पसीना मतलब चर्बी का रोना।', 'fitness'),
    ('No pain, no gain.', 'बिना मेहनत, कोई फल नहीं।', 'fitness'),
    ('Discipline is choosing what you want most over what you want now.', 'अनुशासन यानी जो सबसे ज़रूरी है उसे आज की चाहत से ऊपर रखना।', 'discipline'),
    ('Your only limit is you.', 'आपकी एकमात्र सीमा आप ही हैं।', 'mindset'),
    ('Strong people are harder to kill and more useful in general.', 'मजबूत लोग जीवन में हर तरह से सफल होते हैं।', 'fitness'),
    ('Success starts with self-discipline.', 'सफलता आत्म-अनुशासन से शुरू होती है।', 'discipline'),
    ('कठिनाई ही सफलता की सीढ़ी है।', 'कठिनाई ही सफलता की सीढ़ी है।', 'mindset'),
    ('मेहनत का कोई शॉर्टकट नहीं होता।', 'मेहनत का कोई शॉर्टकट नहीं होता।', 'discipline'),
    ('जब तक तोड़ोगे नहीं, तब तक बनेगा नहीं।', 'जब तक तोड़ोगे नहीं, तब तक बनेगा नहीं।', 'fitness'),
    ('हर दिन एक नया मौका है खुद को बेहतर बनाने का।', 'हर दिन एक नया मौका है खुद को बेहतर बनाने का।', 'mindset');

-- ----------------------------------------------------------------------------
-- SAMPLE LOCKERS (for Karasan branch)
-- ----------------------------------------------------------------------------
INSERT INTO lockers (branch_id, locker_number, status) VALUES
    (1, 'L-001', 'available'),
    (1, 'L-002', 'available'),
    (1, 'L-003', 'available'),
    (1, 'L-004', 'available'),
    (1, 'L-005', 'available'),
    (2, 'L-001', 'available'),
    (2, 'L-002', 'available'),
    (3, 'L-001', 'available'),
    (3, 'L-002', 'available');
