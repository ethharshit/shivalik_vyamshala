-- ============================================================================
-- SHIVALIK VYAMSHALA - Complete Database Schema
-- PostgreSQL 15+
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- BRANCHES
-- ============================================================================
CREATE TABLE branches (
    branch_id       SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    code            VARCHAR(10) UNIQUE NOT NULL,
    city            VARCHAR(100),
    address         TEXT,
    phone           VARCHAR(15),
    status          VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_by      INTEGER,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_branches_status ON branches(status);

-- ============================================================================
-- STAFF (Admin, Manager, Receptionist, Trainer)
-- ============================================================================
CREATE TABLE staff (
    staff_id        SERIAL PRIMARY KEY,
    branch_id       INTEGER REFERENCES branches(branch_id),
    name            VARCHAR(100) NOT NULL,
    phone           VARCHAR(15) UNIQUE NOT NULL,
    email           VARCHAR(100),
    role            VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'receptionist', 'trainer')),
    salary          DECIMAL(10,2) DEFAULT 0,
    status          VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    password_hash   VARCHAR(255),
    last_login      TIMESTAMP,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_staff_phone ON staff(phone);
CREATE INDEX idx_staff_branch ON staff(branch_id);
CREATE INDEX idx_staff_role ON staff(role);

-- ============================================================================
-- CUSTOMERS
-- ============================================================================
CREATE TABLE customers (
    customer_id         SERIAL PRIMARY KEY,
    branch_id           INTEGER REFERENCES branches(branch_id) NOT NULL,
    member_code         VARCHAR(20) UNIQUE NOT NULL,  -- e.g., SVG-KRS-001
    name                VARCHAR(100) NOT NULL,
    phone               VARCHAR(15) UNIQUE NOT NULL,
    age                 INTEGER,
    gender              VARCHAR(10) CHECK (gender IN ('Male', 'Female', 'Other')),
    address             TEXT,
    emergency_contact   VARCHAR(15),
    medical_notes       TEXT,
    height_cm           DECIMAL(5,2) NOT NULL,
    initial_weight      DECIMAL(5,2) NOT NULL,
    initial_bmi         DECIMAL(5,2) NOT NULL,
    profile_photo_url   VARCHAR(500),
    membership_status   VARCHAR(20) DEFAULT 'pending' CHECK (membership_status IN ('pending', 'active', 'frozen', 'expired')),
    admission_date      DATE DEFAULT CURRENT_DATE,
    expiry_date         DATE,
    assigned_trainer_id INTEGER REFERENCES staff(staff_id),
    created_by          INTEGER REFERENCES staff(staff_id),
    approved_by         INTEGER REFERENCES staff(staff_id),
    approved_at         TIMESTAMP,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_branch ON customers(branch_id);
CREATE INDEX idx_customers_status ON customers(membership_status);
CREATE INDEX idx_customers_expiry ON customers(expiry_date);
CREATE INDEX idx_customers_trainer ON customers(assigned_trainer_id);

-- ============================================================================
-- PRICING PLANS (All prices controlled by Admin)
-- ============================================================================
CREATE TABLE pricing_plans (
    plan_id         SERIAL PRIMARY KEY,
    branch_id       INTEGER REFERENCES branches(branch_id),  -- NULL = all branches
    plan_type       VARCHAR(20) NOT NULL CHECK (plan_type IN ('membership', 'admission', 'diet', 'pt', 'locker', 'class', 'guest', 'fine', 'product')),
    plan_name       VARCHAR(100) NOT NULL,
    duration_days   INTEGER DEFAULT 0,
    price           DECIMAL(10,2) NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE,
    created_by      INTEGER REFERENCES staff(staff_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pricing_branch ON pricing_plans(branch_id);
CREATE INDEX idx_pricing_type ON pricing_plans(plan_type);

-- ============================================================================
-- PRICE HISTORY (Audit trail for price changes)
-- ============================================================================
CREATE TABLE price_history (
    id              SERIAL PRIMARY KEY,
    plan_id         INTEGER REFERENCES pricing_plans(plan_id),
    old_price       DECIMAL(10,2),
    new_price       DECIMAL(10,2),
    reason          TEXT NOT NULL,
    effective_from  DATE,
    changed_by      INTEGER REFERENCES staff(staff_id),
    changed_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- PAYMENTS (with PRICE SNAPSHOT - past payments never affected)
-- ============================================================================
CREATE TABLE payments (
    payment_id              SERIAL PRIMARY KEY,
    customer_id             INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id               INTEGER REFERENCES branches(branch_id) NOT NULL,
    plan_id                 INTEGER REFERENCES pricing_plans(plan_id),

    -- SNAPSHOT FIELDS (immutable - capture price at time of payment)
    plan_name               VARCHAR(100) NOT NULL,
    plan_duration           INTEGER NOT NULL,
    price_at_time           DECIMAL(10,2) NOT NULL,
    admission_fee_at_time   DECIMAL(10,2) DEFAULT 0,
    diet_fee_at_time        DECIMAL(10,2) DEFAULT 0,
    locker_fee_at_time      DECIMAL(10,2) DEFAULT 0,
    pt_fee_at_time          DECIMAL(10,2) DEFAULT 0,

    discount_applied        DECIMAL(10,2) DEFAULT 0,
    discount_reason         VARCHAR(200),
    final_amount_paid       DECIMAL(10,2) NOT NULL,
    payment_mode            VARCHAR(10) NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'card')),
    dues_remaining          DECIMAL(10,2) DEFAULT 0,
    status                  VARCHAR(20) DEFAULT 'paid' CHECK (status IN ('paid', 'partial', 'unpaid')),

    start_date              DATE NOT NULL,
    expiry_date             DATE NOT NULL,

    notes                   TEXT,
    receipt_number          VARCHAR(50) UNIQUE,
    recorded_by             INTEGER REFERENCES staff(staff_id),
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Payment edit lock: cannot edit after 24 hours without admin override
    is_locked               BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_payments_customer ON payments(customer_id);
CREATE INDEX idx_payments_branch ON payments(branch_id);
CREATE INDEX idx_payments_date ON payments(created_at);
CREATE INDEX idx_payments_expiry ON payments(expiry_date);

-- ============================================================================
-- BODY METRICS (BMI tracking over time)
-- ============================================================================
CREATE TABLE body_metrics (
    id              SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    weight          DECIMAL(5,2) NOT NULL,
    height_cm       DECIMAL(5,2) NOT NULL,
    bmi             DECIMAL(5,2) NOT NULL,
    body_fat        DECIMAL(5,2),
    muscle_mass     DECIMAL(5,2),
    notes           TEXT,
    recorded_by     INTEGER REFERENCES staff(staff_id),
    recorded_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_metrics_customer ON body_metrics(customer_id);
CREATE INDEX idx_metrics_date ON body_metrics(recorded_at);

-- ============================================================================
-- DIET CHARTS (Paid service - locked until fee paid)
-- ============================================================================
CREATE TABLE diet_charts (
    chart_id        SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    trainer_id      INTEGER REFERENCES staff(staff_id),
    early_morning   TEXT,
    breakfast       TEXT,
    mid_morning     TEXT,
    lunch           TEXT,
    evening         TEXT,
    dinner          TEXT,
    post_workout    TEXT,
    notes           TEXT,
    is_paid         BOOLEAN DEFAULT FALSE,
    valid_till      DATE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_diet_customer ON diet_charts(customer_id);

-- ============================================================================
-- EXERCISE LOGS (Daily by trainer)
-- ============================================================================
CREATE TABLE exercise_logs (
    log_id          SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    trainer_id      INTEGER REFERENCES staff(staff_id),
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    exercise_name   VARCHAR(100) NOT NULL,
    sets            INTEGER,
    reps            INTEGER,
    weight_kg       DECIMAL(5,2),
    duration_mins   INTEGER,
    session_notes   TEXT,
    log_date        DATE DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_exercise_customer ON exercise_logs(customer_id);
CREATE INDEX idx_exercise_date ON exercise_logs(log_date);

-- ============================================================================
-- ATTENDANCE
-- ============================================================================
CREATE TABLE attendance (
    id              SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    check_in        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    check_out       TIMESTAMP,
    marked_by       VARCHAR(20) DEFAULT 'self' CHECK (marked_by IN ('self', 'receptionist'))
);

CREATE INDEX idx_attendance_customer ON attendance(customer_id);
CREATE INDEX idx_attendance_date ON attendance(check_in);

-- ============================================================================
-- STREAKS
-- ============================================================================
CREATE TABLE streaks (
    streak_id                   SERIAL PRIMARY KEY,
    customer_id                 INTEGER REFERENCES customers(customer_id) UNIQUE NOT NULL,
    branch_id                   INTEGER REFERENCES branches(branch_id) NOT NULL,
    current_streak              INTEGER DEFAULT 0,
    longest_streak              INTEGER DEFAULT 0,
    last_checkin_date           DATE,
    freeze_passes_remaining     INTEGER DEFAULT 2,
    updated_at                  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- BADGES
-- ============================================================================
CREATE TABLE badges (
    badge_id        SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    streak_required INTEGER NOT NULL,
    icon            VARCHAR(50),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customer_badges (
    id              SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id) NOT NULL,
    badge_id        INTEGER REFERENCES badges(badge_id) NOT NULL,
    earned_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(customer_id, badge_id)
);

-- ============================================================================
-- PROGRESS PHOTOS
-- ============================================================================
CREATE TABLE progress_photos (
    photo_id            SERIAL PRIMARY KEY,
    customer_id         INTEGER REFERENCES customers(customer_id) NOT NULL,
    branch_id           INTEGER REFERENCES branches(branch_id) NOT NULL,
    uploaded_by_type    VARCHAR(20) CHECK (uploaded_by_type IN ('customer', 'trainer')),
    uploaded_by_id      INTEGER,
    photo_url           VARCHAR(500) NOT NULL,
    photo_type          VARCHAR(20) CHECK (photo_type IN ('front', 'side', 'back')),
    weight_on_day       DECIMAL(5,2),
    bmi_on_day          DECIMAL(5,2),
    streak_day          INTEGER,
    notes               TEXT,
    is_on_leaderboard   BOOLEAN DEFAULT FALSE,
    uploaded_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_photos_customer ON progress_photos(customer_id);

-- ============================================================================
-- ALERTS
-- ============================================================================
CREATE TABLE alerts (
    alert_id        SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id),
    staff_id        INTEGER REFERENCES staff(staff_id),
    branch_id       INTEGER REFERENCES branches(branch_id),
    type            VARCHAR(50) NOT NULL,
    title           VARCHAR(200),
    message         TEXT,
    days_context    INTEGER,
    is_read         BOOLEAN DEFAULT FALSE,
    is_dismissed    BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alerts_customer ON alerts(customer_id);
CREATE INDEX idx_alerts_staff ON alerts(staff_id);
CREATE INDEX idx_alerts_unread ON alerts(is_read) WHERE is_read = FALSE;

-- ============================================================================
-- MOTIVATIONAL MESSAGES
-- ============================================================================
CREATE TABLE motivational_messages (
    id              SERIAL PRIMARY KEY,
    customer_id     INTEGER REFERENCES customers(customer_id),
    branch_id       INTEGER REFERENCES branches(branch_id),
    sent_by_type    VARCHAR(20) CHECK (sent_by_type IN ('system', 'trainer', 'admin', 'manager')),
    sent_by_id      INTEGER,
    message         TEXT NOT NULL,
    type            VARCHAR(30) CHECK (type IN ('personal', 'branch_wide', 'auto_trigger', 'quote_of_day')),
    is_read         BOOLEAN DEFAULT FALSE,
    sent_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE quotes_library (
    quote_id        SERIAL PRIMARY KEY,
    text            TEXT NOT NULL,
    text_hindi      TEXT,
    category        VARCHAR(50),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- OFFERS (Festival discounts)
-- ============================================================================
CREATE TABLE offers (
    offer_id            SERIAL PRIMARY KEY,
    branch_id           INTEGER REFERENCES branches(branch_id),  -- NULL = all
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    offer_type          VARCHAR(20) CHECK (offer_type IN ('flat', 'percent', 'free_days', 'custom')),
    discount_value      DECIMAL(10,2),
    applicable_plans    JSONB,
    valid_from          DATE NOT NULL,
    valid_till          DATE NOT NULL,
    show_to             VARCHAR(20) DEFAULT 'all' CHECK (show_to IN ('all', 'expired', 'new', 'branch')),
    festival_tag        VARCHAR(50),
    banner_image_url    VARCHAR(500),
    whatsapp_sent       BOOLEAN DEFAULT FALSE,
    is_active           BOOLEAN DEFAULT TRUE,
    created_by          INTEGER REFERENCES staff(staff_id),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- FESTIVAL POSTERS
-- ============================================================================
CREATE TABLE festival_posters (
    poster_id           SERIAL PRIMARY KEY,
    title               VARCHAR(200) NOT NULL,
    image_url           VARCHAR(500) NOT NULL,
    festival_tag        VARCHAR(50),
    display_from        DATE NOT NULL,
    display_till        DATE NOT NULL,
    show_to_customers   BOOLEAN DEFAULT TRUE,
    show_to_staff       BOOLEAN DEFAULT TRUE,
    branch_id           INTEGER REFERENCES branches(branch_id),  -- NULL = all
    is_pinned           BOOLEAN DEFAULT FALSE,
    whatsapp_sent       BOOLEAN DEFAULT FALSE,
    status              VARCHAR(20) DEFAULT 'active' CHECK (status IN ('draft', 'active', 'expired')),
    created_by          INTEGER REFERENCES staff(staff_id),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- LOCKERS
-- ============================================================================
CREATE TABLE lockers (
    locker_id           SERIAL PRIMARY KEY,
    branch_id           INTEGER REFERENCES branches(branch_id) NOT NULL,
    locker_number       VARCHAR(20) NOT NULL,
    customer_id         INTEGER REFERENCES customers(customer_id),
    status              VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance')),
    assigned_at         TIMESTAMP,
    expiry_date         DATE,
    UNIQUE(branch_id, locker_number)
);

-- ============================================================================
-- WHATSAPP LOGS
-- ============================================================================
CREATE TABLE whatsapp_logs (
    log_id              SERIAL PRIMARY KEY,
    recipient_phone     VARCHAR(15) NOT NULL,
    recipient_type      VARCHAR(20) CHECK (recipient_type IN ('customer', 'staff')),
    template_name       VARCHAR(100),
    message_body        TEXT,
    status              VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'failed')),
    branch_id           INTEGER REFERENCES branches(branch_id),
    triggered_by        VARCHAR(20),
    error_message       TEXT,
    sent_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_whatsapp_phone ON whatsapp_logs(recipient_phone);

-- ============================================================================
-- OTP CODES
-- ============================================================================
CREATE TABLE otp_codes (
    id              SERIAL PRIMARY KEY,
    phone           VARCHAR(15) NOT NULL,
    code            VARCHAR(6) NOT NULL,
    user_type       VARCHAR(20) CHECK (user_type IN ('customer', 'staff')),
    is_used         BOOLEAN DEFAULT FALSE,
    attempts        INTEGER DEFAULT 0,
    expires_at      TIMESTAMP NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_otp_phone ON otp_codes(phone);

-- ============================================================================
-- AUDIT LOG (Security trail)
-- ============================================================================
CREATE TABLE audit_log (
    id              SERIAL PRIMARY KEY,
    actor_id        INTEGER,
    actor_type      VARCHAR(20),
    action          VARCHAR(100),
    entity_type     VARCHAR(50),
    entity_id       INTEGER,
    old_value       JSONB,
    new_value       JSONB,
    ip_address      VARCHAR(50),
    branch_id       INTEGER,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_actor ON audit_log(actor_id);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);

-- ============================================================================
-- TRIGGERS for auto-updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_branches_updated_at BEFORE UPDATE ON branches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON staff
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pricing_updated_at BEFORE UPDATE ON pricing_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_diet_updated_at BEFORE UPDATE ON diet_charts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
