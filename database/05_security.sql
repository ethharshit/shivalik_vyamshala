-- ============================================================================
-- SECURITY SCHEMA (v4) — Refresh token tracking + revocation
-- ============================================================================

-- Refresh tokens stored as hash (NOT raw token) — if DB leaks, tokens are still safe
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id              SERIAL PRIMARY KEY,
    token_hash      VARCHAR(128) UNIQUE NOT NULL,   -- SHA-256 hex of refresh token
    user_type       VARCHAR(20) NOT NULL CHECK (user_type IN ('staff', 'customer')),
    user_id         INTEGER NOT NULL,
    issued_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at      TIMESTAMP NOT NULL,
    revoked_at      TIMESTAMP,
    ip_address      VARCHAR(50),
    user_agent      VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_rt_user ON refresh_tokens(user_type, user_id);
CREATE INDEX IF NOT EXISTS idx_rt_hash ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_rt_expires ON refresh_tokens(expires_at);
