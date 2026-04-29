# 📒 Changelog

All notable changes to the Shivalik Vyamshala project.

---

## [1.0.0] — Production Release — April 2026

The complete delivery release.

### 🎯 Customer-facing Features

#### Member Management
- Member registration with auto-generated codes (`SVG-KRS-001` style)
- Pending approval workflow
- Branch-isolated member visibility
- Trainer assignment
- Search by name / phone / member code with pagination

#### Streak System
- Smart streak tracking with auto-skip Sundays + festival holidays
- Multiple streak states (Cold / Active / Hot / Legend)
- Animated streak pill in mobile app
- Branch leaderboard

#### Payments
- Multiple plans (regular, quarterly, half-yearly, yearly, guest)
- Cash / UPI / Card payment modes
- Auto-receipt generation
- Price snapshot pattern (old receipts never break)
- Daily collection tracking

#### Mobile Customer App
- Dashboard with quote of the day, streak pill, offers banner
- BMI progress charts
- Diet chart from trainer
- Payment history
- Calendar view of attendance
- Leaderboard
- Active offers
- Notifications
- Feedback submission with rating
- Profile screen with logout

#### Web Admin Panel
- Role-aware sidebar (Admin / Manager / Receptionist / Trainer views)
- Dashboard with branch insights
- Members list with filters
- Add/edit member form
- Pending approvals workflow
- Payment recording with auto-fill
- Pricing plans CRUD with price history
- Branches management
- Reports (revenue, member growth, attendance trends)

### 🛠️ Operational Tools

#### Receptionist
- ⚡ Quick Check-In page (instant search + click)
- 🎟️ Guest Passes (day/weekly/trial sales)
- ➕ Add Member with payment in one form
- 🔐 Locker assignment

#### Trainer
- 💪 My Members dashboard
- ⚠️ At-risk members list (streak about to break)
- 😴 Inactive 7+ days list
- 📊 BMI updates pending list
- 🏆 Top performers
- BMI logging per member
- Diet chart create/edit
- Personal motivation messages
- Exercise logging

#### Manager
- 📊 Branch Insights dashboard
- 💰 Revenue this month vs last month
- 📈 Daily check-in trend chart (last 7 days)
- 👔 Trainer performance table
- 🏋️ Equipment tracking + maintenance log
- 📢 Announcements (typed, audience-targeted, pinned)
- 📅 Holidays/closures management
- 💬 Feedback inbox with response system
- Staff management

#### Admin
- All manager features +
- 🏢 Branches CRUD
- 💰 Pricing plans CRUD
- 💭 Quotes Library (English + Hindi)
- All-branch oversight
- Pending approvals queue
- Audit log

### 🏗️ System / Infrastructure

#### Authentication & Security
- OTP-based login (no passwords)
- JWT access tokens (1-hour expiry)
- Refresh tokens (7-day expiry, hashed in DB)
- Production safety checks (refuse to start with weak secrets)
- Rate limiting (configurable)
- Branch isolation in all queries
- Audit logging for important actions
- helmet.js security headers
- CORS strict origin whitelist

#### Performance
- Node.js cluster mode (utilizes all CPU cores)
- Connection pooling (40 connections per worker)
- Promise.all parallelization in dashboard + members list
- In-memory TTL cache for hot endpoints (quotes, etc.)
- Indexed database queries (<2ms execution)
- Cached health checks

#### Database
- 31 PostgreSQL tables
- 5 SQL migrations (schema + seed + extras + security)
- Foreign key constraints + cascading deletes where appropriate
- Indexes on hot lookup paths
- Auto-update triggers for `updated_at` columns

#### Deployment
- One-command Docker Compose deployment
- Auto-migration on first startup
- Production safety checks
- Cluster mode in Dockerfile
- Health check endpoints
- Backup + restore scripts
- Server setup script for Ubuntu

### 📚 Documentation

- `HANDOVER.md` — main delivery doc
- `README.md` — project overview
- `QUICKSTART.md` — 5-minute local setup
- `docs/DEPLOYMENT.md` — production deployment
- `docs/USER_GUIDE.md` — role-by-role usage guide
- `docs/TROUBLESHOOTING.md` — common issues
- `docs/FEATURES.md` — complete feature list
- `docs/SECURITY_AUDIT.md` — security review

### 📊 Stats

- 84+ source files
- ~12,000 lines of code
- 80+ API endpoints
- 20+ web admin pages
- 14 mobile screens
- 31 database tables
- 5 SQL migrations
- 5 user roles
- 3 pre-seeded branches

---

## Pre-1.0 Development History

### Phase 4 — Performance + Documentation (April 2026)
- Real performance benchmarks with autocannon
- Identified bottlenecks (single-process Node.js, sequential queries, tight rate limits)
- Applied 7 performance optimizations
- Added cluster mode + cache + bigger pool
- Comprehensive customer documentation
- Backup/restore/healthcheck scripts

### Phase 3 — Operational Roles (April 2026)
- Receptionist features (Quick Check-In, Guest Passes)
- Trainer dashboard with action lists
- Manager dashboard with branch insights
- Equipment tracking
- Announcements system
- Staff attendance scaffolding

### Phase 2 — Customer + Admin (April 2026)
- Mobile customer app (12 screens)
- Admin features (Quotes, Lockers, Holidays, Feedback)
- Festival offers management
- BMI tracking + diet charts
- Notification system

### Phase 1 — Foundation (April 2026)
- Database schema design
- Backend API skeleton
- Authentication with OTP + JWT + refresh tokens
- Branch isolation pattern
- Member CRUD with pending approval
- Payment recording with price snapshots
- Streak engine with Sunday auto-skip
- Web admin scaffold with React + Vite
- Docker Compose deployment

---

## Roadmap (Future Versions)

### v1.1 — WhatsApp & SMS (Planned)
- Wati.io / Interakt integration
- SMS OTP via MSG91
- Welcome messages, payment receipts, expiry reminders
- Branch announcements via WhatsApp

### v1.2 — Push Notifications (Planned)
- Firebase Cloud Messaging
- Mobile app push for offers, messages, alerts

### v1.3 — Image Uploads (Planned)
- Progress photos via Cloudflare R2
- Member profile pictures
- Equipment photos

### v1.4 — Advanced Features (Planned)
- Group classes scheduling (yoga, zumba)
- Member referral rewards program
- Supplement inventory
- Trainer scheduling
- Multi-language UI (Hindi/English toggle)

---

*This is a living document. Future versions will append here.*
