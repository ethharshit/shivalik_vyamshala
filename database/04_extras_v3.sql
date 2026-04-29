-- ============================================================================
-- ADDITIONAL TABLES (v3) — Receptionist / Trainer / Manager features
-- ============================================================================

-- GUEST PASSES (walk-in passes sold by receptionist)
CREATE TABLE IF NOT EXISTS guest_passes (
    pass_id         SERIAL PRIMARY KEY,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    guest_name      VARCHAR(100) NOT NULL,
    guest_phone     VARCHAR(15),
    pass_type       VARCHAR(20) DEFAULT 'day' CHECK (pass_type IN ('day', 'weekly', 'trial')),
    valid_from      DATE NOT NULL,
    valid_till      DATE NOT NULL,
    price_paid      DECIMAL(10,2) NOT NULL,
    payment_mode    VARCHAR(10) CHECK (payment_mode IN ('cash', 'upi', 'card')),
    referred_by     INTEGER REFERENCES customers(customer_id),  -- if referred by existing member
    converted_to_member  BOOLEAN DEFAULT FALSE,
    notes           TEXT,
    sold_by         INTEGER REFERENCES staff(staff_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_guest_passes_branch ON guest_passes(branch_id);
CREATE INDEX IF NOT EXISTS idx_guest_passes_validity ON guest_passes(valid_till);

-- EQUIPMENT (gym equipment inventory + maintenance)
CREATE TABLE IF NOT EXISTS equipment (
    equipment_id    SERIAL PRIMARY KEY,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    name            VARCHAR(100) NOT NULL,
    category        VARCHAR(50),  -- cardio, strength, free_weights, accessories
    serial_number   VARCHAR(100),
    purchase_date   DATE,
    purchase_price  DECIMAL(10,2),
    status          VARCHAR(20) DEFAULT 'working' CHECK (status IN ('working', 'maintenance', 'broken', 'retired')),
    last_serviced   DATE,
    next_service    DATE,
    notes           TEXT,
    added_by        INTEGER REFERENCES staff(staff_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_equipment_branch ON equipment(branch_id);
CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(status);

DROP TRIGGER IF EXISTS update_equipment_updated_at ON equipment;
CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON equipment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- EQUIPMENT MAINTENANCE LOG
CREATE TABLE IF NOT EXISTS equipment_maintenance (
    log_id          SERIAL PRIMARY KEY,
    equipment_id    INTEGER REFERENCES equipment(equipment_id) NOT NULL,
    type            VARCHAR(20) CHECK (type IN ('routine', 'repair', 'inspection')),
    description     TEXT,
    cost            DECIMAL(10,2),
    performed_by    VARCHAR(100),  -- name of vendor / technician
    logged_by       INTEGER REFERENCES staff(staff_id),
    service_date    DATE DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ANNOUNCEMENTS (manager/admin posts branch-wide message)
CREATE TABLE IF NOT EXISTS announcements (
    announcement_id SERIAL PRIMARY KEY,
    branch_id       INTEGER REFERENCES branches(branch_id),  -- NULL = all branches
    title           VARCHAR(200) NOT NULL,
    body            TEXT NOT NULL,
    type            VARCHAR(20) DEFAULT 'general' CHECK (type IN ('general', 'urgent', 'event', 'closure', 'celebration')),
    audience        VARCHAR(20) DEFAULT 'all' CHECK (audience IN ('all', 'customers', 'staff')),
    valid_from      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_till      TIMESTAMP,
    is_pinned       BOOLEAN DEFAULT FALSE,
    sent_via_whatsapp BOOLEAN DEFAULT FALSE,
    created_by      INTEGER REFERENCES staff(staff_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_announcements_branch ON announcements(branch_id);
CREATE INDEX IF NOT EXISTS idx_announcements_validity ON announcements(valid_till);

-- STAFF ATTENDANCE (track when staff clock in/out)
CREATE TABLE IF NOT EXISTS staff_attendance (
    id              SERIAL PRIMARY KEY,
    staff_id        INTEGER REFERENCES staff(staff_id) NOT NULL,
    branch_id       INTEGER REFERENCES branches(branch_id) NOT NULL,
    check_in        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    check_out       TIMESTAMP,
    work_hours      DECIMAL(4,2),
    notes           TEXT
);

CREATE INDEX IF NOT EXISTS idx_staff_att_staff ON staff_attendance(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_att_date ON staff_attendance(check_in);
