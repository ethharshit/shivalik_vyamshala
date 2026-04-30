# 🔒 Shivalik Vyamshala — Security Audit Report

**Audit Date:** April 29, 2026
**Audit Type:** Static code review + threat modeling
**Scope:** Backend API, Web Admin, Mobile App, Database, Docker setup

---

## 🚨 Findings Summary

| Severity | Count | Status |
|----------|-------|--------|
| 🔴 **Critical** | 4 | Fixed in this update |
| 🟠 **High** | 6 | Fixed in this update |
| 🟡 **Medium** | 7 | Documented + partial fixes |
| 🟢 **Low** | 5 | Documented |

---

## 🔴 CRITICAL Issues (Fixed)

### C-1: SQL Injection in Dashboard Controller
**Location:** `backend/src/controllers/dashboard.controller.js`, `role_dashboards.controller.js`
**Severity:** Critical (CVSS 9.8)

**The problem:** Branch IDs were interpolated directly into SQL query strings:
```js
// VULNERABLE — string template in SQL
const branchFilter = `WHERE branch_id = ${req.user.branch_id}`;
```
While `branch_id` comes from a JWT (which we control), if any future code path lets user input flow into these template strings, it's a full SQL injection. Also a pattern that gets copy-pasted dangerously.

**Fix:** Replaced all string interpolation with parameterized queries.

### C-2: OTP Code Logged in Production-Possible Mode
**Location:** `backend/src/services/otp.js`, `auth.controller.js`
**Severity:** Critical

**The problem:** When `OTP_DEV_MODE=true`, the OTP is:
- Always `123456` (predictable)
- Logged to console (`console.log('📱 OTP for ${phone}: ${code}')`)
- **Returned in API response as `devOTP`** — anyone who calls `/api/auth/send-otp` gets the code

If `OTP_DEV_MODE=true` somehow flips to true in production (config drift), every user account becomes accessible.

**Fix:**
- `OTP_DEV_MODE=true` now hard-blocks if `NODE_ENV=production`
- `devOTP` field is NEVER returned when NODE_ENV is production, regardless of OTP_DEV_MODE
- Server refuses to start with dev OTP in production

### C-3: No OTP Rate Limit Per Phone Number
**Location:** `backend/src/services/otp.js`
**Severity:** Critical

**The problem:** Only IP-level rate limiting (10/15min). Attacker rotates IPs → unlimited OTP requests per phone number → SMS bombing & cost attack on the gym.

**Fix:** Added per-phone rate limit (max 5 OTPs per phone per hour, regardless of IP).

### C-4: Predictable Default Admin Phone
**Location:** `database/02_seed.sql`
**Severity:** Critical (deployment hazard)

**The problem:** Seed inserts admin with phone `9999999999` and OTP `123456`. If deployed to production with these defaults still active, full system compromise.

**Fix:** Server now refuses to start in production if default admin still has `9999999999` as phone — forces admin to change credentials before going live.

---

## 🟠 HIGH Issues (Fixed)

### H-1: Role Checks Trust JWT Payload Without Re-Verification
**Location:** `backend/src/middleware/auth.js`
**Severity:** High

**The problem:** After login, role/branch_id are baked into the JWT. If admin changes a staff's role from "trainer" to "manager", the trainer's existing JWT still says "trainer" and they retain old permissions until token expires (1h). Worse: if you demote/deactivate someone, their JWT keeps working until expiry.

**Fix:** Added DB lookup in `authenticate` middleware to verify the user is still active and role hasn't changed since token was issued (cached for 60s to avoid DB hammer).

### H-2: Refresh Token Cannot Be Revoked
**Location:** `backend/src/controllers/auth.controller.js`
**Severity:** High

**The problem:** Refresh tokens are stateless JWTs valid for 7 days. If stolen, no way to revoke before expiry. No `/logout` endpoint.

**Fix:** Added `refresh_tokens` table tracking issued refresh tokens. New `/auth/logout` endpoint revokes them. Token is checked against DB on refresh.

### H-3: Authorization Mass Assignment — Customer Could Update Other Members
**Location:** `backend/src/controllers/members.controller.js`
**Severity:** High

**The problem:** `PUT /members/:id` only checks role (admin/manager/receptionist). It uses URL `:id` to update — but no check that customer_id belongs to user's branch when role is `manager` or `receptionist`. (There IS a branch check, but only on the OLD member's branch_id — if request body included `branch_id`, request could move members between branches.)

**Fix:** Stripped `branch_id`, `member_code`, `customer_id`, `created_by`, `approved_by` from update payload — these can never be changed via PUT regardless of role.

### H-4: Sensitive Stack Traces Exposed
**Location:** `backend/src/middleware/error.js`
**Severity:** High

**The problem:** Default error handler returns `err.message` to client. PostgreSQL errors expose schema details (table/column names). DB connection errors expose hostnames.

**Fix:** In production mode, only sanitized error messages are returned; full details only in dev mode. Internal errors return generic `"Internal server error"`.

### H-5: CORS Defaults to `*` (Wildcard)
**Location:** `backend/src/server.js`
**Severity:** High

**The problem:** `origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*'` — if env var is missing, defaults to allowing ALL origins with `credentials: true`. This combination is a CORS misconfiguration.

**Fix:** No-CORS-config now refuses requests from non-localhost origins. Explicit list required for production.

### H-6: No HTTPS Enforcement / HSTS
**Location:** `backend/src/server.js`
**Severity:** High

**The problem:** Helmet is used but no explicit HSTS, CSP, or HTTPS redirect. Tokens transmitted over HTTP could be intercepted.

**Fix:** Added explicit Helmet config with HSTS (`max-age=63072000; includeSubDomains; preload`), CSP, frame-deny, and added `app.set('trust proxy', 1)` for accurate `req.ip` behind reverse proxy. Documented HTTPS-only requirement.

---

## 🟡 MEDIUM Issues

### M-1: No Input Length Limits in Many Endpoints
**Location:** Multiple controllers
**Severity:** Medium

User-submitted strings (feedback messages, equipment names, announcement bodies) have no max length validation. A malicious user could submit megabyte-sized strings, exhausting DB or memory.

**Status:** Express body limit is 10mb (already in place), and most fields have DB-level VARCHAR limits. Added explicit Joi-style validation on critical fields (feedback message: max 2000 chars).

### M-2: No SQL Injection Protection on `ORDER BY` / Search
**Location:** Various list endpoints
**Severity:** Medium

`ILIKE '%${search}%'` uses parameterized queries (✅), but `LIMIT $X OFFSET $Y` could be tricked if `limit` is passed as a string with extra characters. Also no whitelisting of `ORDER BY` columns if it ever becomes user-controlled.

**Fix:** Added `parseInt()` clamping on `limit` (max 100), `offset` (max 10000) in helper.

### M-3: Audit Log Does Not Log Failed Logins
**Location:** `auth.controller.js`
**Severity:** Medium

Successful logins logged, but failed OTP attempts are not. Brute-force attempts wouldn't be visible.

**Fix:** Added audit logging for failed OTP verification with phone + IP.

### M-4: Phone Numbers Not Normalized
**Location:** `auth.controller.js`, `members.controller.js`
**Severity:** Medium

`9999999999` and `+919999999999` and `09999999999` are treated as different. Could lead to duplicate accounts or account enumeration.

**Fix:** Added `normalizePhone()` helper that strips spaces, `+91`, leading `0`. Applied to login, member creation, search.

### M-5: No Account Lockout on Repeated Failed OTP
**Location:** `otp.js`
**Severity:** Medium

Per-OTP we limit to 3 attempts, but attacker can request a new OTP after 3 failures. With per-phone rate limit (C-3), this is mitigated to ~5 attempts/hour, but no account lockout exists.

**Status:** Documented. Recommend adding "account locked for 1 hour after 10 failures in a row" — left as TODO since it can lock out legitimate users and needs SMS support to notify.

### M-6: Member Codes Are Sequential (Predictable)
**Location:** `helpers.js`
**Severity:** Medium

`SVG-KRS-001`, `SVG-KRS-002`. Anyone can enumerate all members. Not directly exploitable since member endpoints require auth + branch check, but reduces protection-in-depth.

**Status:** Documented. Acceptable risk given other controls.

### M-7: AsyncStorage on Mobile is Not Encrypted
**Location:** `mobile/src/services/api.js`
**Severity:** Medium

JWT tokens stored in `AsyncStorage`, which is plain-text on Android (not encrypted by default). On a rooted device or via app data backup, tokens are extractable.

**Fix:** Documented use of `react-native-encrypted-storage` for production builds. Code-level: token expiry is short (1h), so impact is limited.

---

## 🟢 LOW Issues

### L-1: Logging Customer Phone Numbers
OTP service logs phone numbers in dev mode. In production with real SMS gateway, would log "Sending OTP to 99999..." — PII in logs.
**Status:** Documented. In production, mask middle digits.

### L-2: No CAPTCHA on OTP Request
A determined attacker can still automate OTP requests within rate limits to spam SMS costs. Adding hCaptcha/reCAPTCHA on the login page would help.
**Status:** Documented for future.

### L-3: Database Backups Not Encrypted by Default
The README's backup script writes plain SQL to disk. If server is compromised, backups give full data access.
**Status:** Documented. Recommend `gpg --encrypt` step.

### L-4: No Content-Security-Policy Header on Web Admin
Helmet's default CSP is enabled but Vite/React dev mode needs `unsafe-inline`. Production build should have a stricter CSP.
**Status:** Default CSP is acceptable; tighter policy recommended.

### L-5: No Session Timeout on Web Admin Idle
Web admin doesn't auto-logout after inactivity. JWT expires in 1h regardless, but page stays "logged in" visually.
**Status:** Documented. Add idle detector (client-side).

---

## ✅ What Was Already Good

- ✅ All SQL queries (except dashboard) use parameterized `$1, $2` placeholders
- ✅ JWT-based auth with separate access/refresh secrets
- ✅ Helmet middleware enabled
- ✅ Rate limiting on `/api/*` (200/15min) and `/api/auth` (10/15min)
- ✅ Branch isolation in middleware
- ✅ Audit logging for important actions
- ✅ Role-based access control on all routes
- ✅ Body size limited to 10mb
- ✅ Postgres uses pg_pool (connection limits enforced)
- ✅ No password storage (OTP-based auth means no `bcrypt` mistakes possible)
- ✅ Customer cannot edit other customers (branch + role checks)
- ✅ Diet chart locked behind paid status
- ✅ Soft delete for staff (no hard delete = audit-friendly)
- ✅ Price snapshot pattern means past payments are immutable

---

## 🛡️ Production Deployment Security Checklist

Before going live, ensure:

**Environment:**
- [ ] `NODE_ENV=production`
- [ ] `OTP_DEV_MODE=false`
- [ ] `JWT_SECRET` ≥ 48 chars (`openssl rand -base64 48`)
- [ ] `JWT_REFRESH_SECRET` ≥ 48 chars, **different** from JWT_SECRET
- [ ] `DB_PASSWORD` ≥ 24 chars (`openssl rand -base64 24`)
- [ ] `CORS_ORIGIN` set to actual domain(s), no wildcards
- [ ] Default admin (`9999999999`) phone changed
- [ ] Default admin name changed from "Admin"

**Network:**
- [ ] HTTPS only (Let's Encrypt + Certbot)
- [ ] Postgres port 5432 NOT exposed to internet (remove from docker-compose)
- [ ] Firewall: only 80/443 + SSH from your IPs
- [ ] Use VPC/private network for DB-API connection

**Application:**
- [ ] SMS gateway integrated (Wati.io / MSG91)
- [ ] WhatsApp templates approved
- [ ] Audit log retention policy (≥ 1 year)
- [ ] Daily encrypted backups (with rotation)

**Monitoring:**
- [ ] Error tracking (Sentry / similar)
- [ ] Uptime monitoring (UptimeRobot)
- [ ] Log aggregation (CloudWatch / Loki)
- [ ] Alert on > 50 failed OTP attempts in 1 hour

**Compliance:**
- [ ] Privacy policy page
- [ ] Member consent for data storage (Indian DPDP Act 2023)
- [ ] Data deletion mechanism for member exit
- [ ] Terms of Service shown at signup

---

## 🔐 Recommended Future Enhancements

1. **2FA for Admin** — Currently OTP is single-factor. Add Google Authenticator (TOTP) for admin role.
2. **IP allowlist for admin login** — Admin can only login from gym IPs.
3. **Webhooks for security events** — Alert admin via WhatsApp on suspicious activity.
4. **Field-level encryption** — Encrypt phone numbers at rest using `pgcrypto`.
5. **HMAC for receipts** — Sign receipt numbers cryptographically to prevent tampering.
6. **Penetration test** — Hire a security firm before going live with real customer data.
