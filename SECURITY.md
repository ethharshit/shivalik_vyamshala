# 🔐 Security Policy

Thank you for helping keep Shivalik Vyamshala secure.

## Reporting a Vulnerability

**Please do NOT report security vulnerabilities via public GitHub issues.**

Instead, report security issues privately:

- **Email:** security@shivalikvyamshala.in
- **Or use GitHub's private vulnerability reporting:** Go to the [Security tab](../../security/advisories) → "Report a vulnerability"

When reporting, please include:

- A clear description of the issue
- Steps to reproduce
- Affected version/commit
- Potential impact (data leak, account takeover, etc.)
- Suggested fix if you have one

We'll acknowledge your report within 48 hours and work with you on a fix timeline.

---

## Supported Versions

| Version | Status |
|---------|--------|
| 1.x     | ✅ Active development — security fixes applied promptly |
| < 1.0   | ❌ Pre-release, no security support |

---

## Security Practices in this Project

- **No passwords** — OTP-based authentication only
- **JWT with short expiry** — 1-hour access tokens, 7-day refresh tokens
- **Refresh tokens are hashed** in DB (SHA-256), never stored as plaintext
- **Production safety checks** — backend refuses to start with weak secrets
- **Rate limiting** on auth endpoints (configurable, default 30/15min in prod)
- **SQL injection protection** — all queries use parameterized statements
- **Branch isolation** — every query enforces user's branch scope (non-admin)
- **CORS** — strict origin whitelist
- **Helmet.js** — security headers
- **Audit logging** — all important actions tracked in DB

See [`docs/SECURITY_AUDIT.md`](./docs/SECURITY_AUDIT.md) for the full security review.

---

## Hall of Fame

If you report a valid security issue, with your permission we'll add you here.

*(empty — be the first!)*
