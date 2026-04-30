-- ============================================================================
-- ADDITIONAL TABLES (added v2)
-- ============================================================================

-- HOLIDAYS / CLOSURES
-- Days when gym is closed (other than Sundays which are auto-rest).
-- Streak doesn't break on these days.
CREATE TABLE IF NOT EXISTS holidays (
    holiday_id      SERIAL PRIMARY KEY,
    date            DATE NOT NULL,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    branch_id       INTEGER REFERENCES branches(branch_id),  -- NULL = all branches
    type            VARCHAR(20) DEFAULT 'closed' CHECK (type IN ('closed', 'half_day', 'special')),
    notify_members  BOOLEAN DEFAULT TRUE,
    created_by      INTEGER REFERENCES staff(staff_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date, branch_id)
);

CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);
CREATE INDEX IF NOT EXISTS idx_holidays_branch ON holidays(branch_id);

-- FEEDBACK / COMPLAINTS
CREATE TABLE IF NOT EXISTS feedback (
    feedback_id     SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    type            VARCHAR(20) DEFAULT 'general' CHECK (type IN ('general', 'complaint', 'suggestion', 'compliment', 'equipment', 'staff', 'cleanliness')),
    subject         VARCHAR(200),
    message         TEXT NOT NULL,
    rating          INTEGER CHECK (rating BETWEEN 1 AND 5),
    status          VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'dismissed')),
    admin_response  TEXT,
    responded_by    INTEGER REFERENCES staff(staff_id),
    responded_at    TIMESTAMP,
    is_anonymous    BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_customer ON feedback(customer_id);
CREATE INDEX IF NOT EXISTS idx_feedback_branch ON feedback(branch_id);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);

-- Auto-update trigger for feedback
DROP TRIGGER IF EXISTS update_feedback_updated_at ON feedback;
CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
