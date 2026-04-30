# 📋 Project Handover — Shivalik Vyamshala

**शिवालिक व्यामशाला** — Complete Gym Management System
**Delivered:** April 2026
**Branches:** Karasan (Main) · Shahzadpur · Pathreri (Ambala)

---

## ✅ What's Been Built

A complete gym management system across **3 platforms**:

### 🖥️ Web Admin Panel (for staff)
Used by Admin, Manager, Receptionist, and Trainer roles. Each sees only the features relevant to them. Opens at `http://localhost:3000` (or your server IP).

### 📱 Mobile Customer App (for members)
React Native app for both Android and iOS — members can check streaks, BMI, payments, leaderboard, offers, and submit feedback.

### 🗄️ Backend API (powers everything)
Node.js + Express + PostgreSQL. Runs on port 4000. Has 80+ endpoints covering every feature.

---

## 🚀 First-Time Setup (5 minutes)

### Local trial (your laptop)

```bash
# 1. Install Docker Desktop (one-time): https://docker.com/products/docker-desktop

# 2. Start everything
cd shivalik-vyamshala
cp .env.example .env
docker compose up -d --build

# 3. Open in browser
http://localhost:3000
```

> 💻 **Different OS?** See **`docs/INSTALL.md`** for step-by-step setup on Windows / macOS / Linux (with native install options too).

### Login as Admin
- **Phone:** `9999999999`
- **OTP:** `123456` (shown in dev mode)

### Other test accounts
| Role | Phone | OTP |
|------|-------|-----|
| Admin | `9999999999` | `123456` |
| Manager (Karasan) | `9000000001` | `123456` |
| Receptionist (Karasan) | `9000000002` | `123456` |
| Trainer (Karasan) | `9000000003` | `123456` |

---

## 🎯 What Each Role Can Do

| Role | What they see |
|------|---------------|
| **Admin** | Full access — branches, pricing, all reports, staff management, quotes library, all branches' data |
| **Manager** | Their branch only — staff, equipment, announcements, branch insights, reports |
| **Receptionist** | Front desk — check-ins, guest passes, member registration, payments |
| **Trainer** | Their assigned members — at-risk lists, BMI updates, diet charts, motivation |
| **Customer** | Mobile app — streak, BMI, payments, calendar, offers, feedback |

→ Full role guide: `docs/USER_GUIDE.md`

---

## 📊 Features Summary

**45+ features across 9 functional areas:**

✅ Member management (with admin approval workflow)
✅ Streak tracking (auto-skips Sundays + festival holidays)
✅ Branch isolation (each branch sees its own data)
✅ Payment recording with price snapshot (history never breaks on price changes)
✅ Pricing plans with version history
✅ BMI tracking + diet chart management
✅ Festival offers + announcements
✅ Locker management
✅ Equipment tracking with maintenance log
✅ Customer feedback / complaints inbox
✅ Holiday closures (don't break streak)
✅ Guest passes (day/weekly/trial)
✅ Quick check-in for receptionists
✅ Trainer dashboard (at-risk, inactive, BMI-pending lists)
✅ Manager insights (revenue, trainer performance, equipment health)
✅ Quotes library (Daily motivation in English + Hindi)
✅ Leaderboard (motivate top performers)
✅ Customer mobile app with dark theme
✅ Role-based access control
✅ JWT authentication + OTP login

→ Full feature list with details: `docs/FEATURES.md`

---

## 📂 Folder Structure

```
shivalik-vyamshala/
├── backend/              # API server (Node.js + Express)
├── web-admin/            # Staff web panel (React + Vite)
├── mobile/               # Customer mobile app (React Native)
├── database/             # 5 SQL migration files
├── docs/                 # All documentation
│   ├── DEPLOYMENT.md     # → Production server setup
│   ├── USER_GUIDE.md     # → How to use each role
│   ├── TROUBLESHOOTING.md # → When things break
│   ├── FEATURES.md       # → Complete feature list
│   └── SECURITY_AUDIT.md # → Security review
├── scripts/              # Backup, restore, health check
├── docker-compose.yml    # One-command deploy
├── .env.example          # Environment template
├── HANDOVER.md           # This file
├── QUICKSTART.md         # 5-minute local setup
└── README.md             # Project overview
```

---

## 🚀 Going Live (Production Deployment)

For production deployment to a cloud server (DigitalOcean recommended), see:

→ **`docs/DEPLOYMENT.md`** — Complete step-by-step guide

Key steps in summary:
1. Provision a DigitalOcean droplet (~₹500/month)
2. Run the `scripts/setup-server.sh` script
3. Update `.env` with strong secrets
4. Run `docker compose up -d`
5. Set up nginx + SSL with Let's Encrypt
6. Configure WhatsApp gateway (Wati.io / Interakt)

**Pre-launch checklist** is in `docs/DEPLOYMENT.md` — please run through it before going live.

---

## 🔐 Security — IMPORTANT for Production

The system has built-in security checks that **refuse to start in production mode** if defaults are not changed. You MUST update before going live:

```bash
# Generate strong secrets
openssl rand -base64 48        # for JWT_SECRET
openssl rand -base64 48        # for JWT_REFRESH_SECRET
openssl rand -base64 24        # for DB_PASSWORD
```

Set in `.env`:
```bash
NODE_ENV=production
DB_PASSWORD=<generated-above>
JWT_SECRET=<generated-above>
JWT_REFRESH_SECRET=<generated-above-different>
OTP_DEV_MODE=false              # disables 123456 default OTP
CORS_ORIGIN=https://yourdomain.com
```

→ See `docs/SECURITY_AUDIT.md` for the complete security checklist.

---

## 📱 Mobile App Build

The mobile app **source code is included** but APK/IPA builds need to be done by your developer:

**For Android:**
```bash
cd mobile/android
./gradlew assembleRelease
# APK ends up at: android/app/build/outputs/apk/release/app-release.apk
```

**For iOS:**
- Open `mobile/ios` in Xcode on a Mac
- Configure signing certificate
- Archive → Distribute

→ See `docs/DEPLOYMENT.md` for store submission guidance.

---

## ⚠️ What's NOT Included (and how to add it)

These features have placeholder code but need external service accounts:

| Feature | Required Account | Documentation |
|---------|------------------|---------------|
| WhatsApp messages | Wati.io OR Interakt | https://wati.io / https://interakt.shop |
| Push notifications | Firebase Cloud Messaging | https://firebase.google.com |
| Image uploads (progress photos) | AWS S3 OR Cloudflare R2 | https://r2.cloudflare.com |
| SMS OTP (when leaving dev mode) | MSG91, Twilio, or Fast2SMS | https://msg91.com |

Configuration goes in `.env` — placeholders are pre-defined.

---

## 🗄️ Database Migrations — IMPORTANT

The database has **5 migration files** that load in alphabetical order:

```
database/01_schema.sql       # Core tables
database/02_seed.sql         # Default branches, staff, pricing
database/03_extras.sql       # Holidays, feedback
database/04_extras_v3.sql    # Guest passes, equipment, announcements
database/05_security.sql     # Refresh tokens (CRITICAL — required for OTP)
```

**Docker compose loads these automatically.** If running PostgreSQL outside Docker, see the manual loading instructions in `docs/DEPLOYMENT.md`.

⚠️ **Skipping `05_security.sql` will break OTP login.**

---

## 🧰 Useful Commands

```bash
# Start everything
docker compose up -d

# Stop everything (data is preserved)
docker compose down

# View logs
docker compose logs -f backend
docker compose logs -f web-admin

# Restart just one service
docker compose restart backend

# Backup database
./scripts/backup.sh

# Restore database
./scripts/restore.sh backups/backup-2026-04-29.sql.gz

# Health check
./scripts/healthcheck.sh

# Reset everything (⚠️ wipes all data)
docker compose down -v && docker compose up -d
```

---

## 🆘 Need Help?

| Issue | See |
|-------|-----|
| Can't install on my OS | `docs/INSTALL.md` |
| Something not working | `docs/TROUBLESHOOTING.md` |
| How to use as Admin/Manager/etc | `docs/USER_GUIDE.md` |
| Can't deploy to production | `docs/DEPLOYMENT.md` |
| Want to add WhatsApp / SMS | `docs/DEPLOYMENT.md` § Integrations |
| Security questions | `docs/SECURITY_AUDIT.md` |
| Don't see a feature you wanted | `docs/FEATURES.md` for full list |

---

## 📞 Default Branch Information

The system is pre-seeded with your 3 branches. You can edit these from Admin → Branches:

| Branch | Code | City |
|--------|------|------|
| Karasan (Main) | KRS | Ambala, Haryana |
| Shahzadpur | SZP | Ambala, Haryana |
| Pathreri | PTR | Ambala, Haryana |

Member IDs auto-generate as `SVG-{BRANCH}-{NUMBER}` e.g. `SVG-KRS-001`.

---

## 🎓 Training Your Staff

I recommend the following onboarding order:

1. **Admin** — Read `docs/USER_GUIDE.md` § Admin (45 min)
2. **Receptionist** — Read § Receptionist (20 min) — focus on Quick Check-in, Add Member, Record Payment, Guest Passes
3. **Manager** — Read § Manager (30 min) — focus on Branch Insights, Announcements, Equipment
4. **Trainer** — Read § Trainer (20 min) — focus on My Members dashboard, BMI updates, Messages

Each role guide is short and focused on their daily workflow.

---

## ✨ Project Stats

- **84+ source files**
- **80+ API endpoints**
- **20+ admin pages**
- **14 mobile screens**
- **31 database tables**
- **5 migration files**
- **~12,000 lines of code**

Ready to deploy. Welcome to your gym's digital backbone! 🏋️

---

<div align="center">

**Built with ❤️ for Shivalik Vyamshala**

by **Harshit Gupta** — *स्वस्थ रहो, मजबूत रहो*

</div>
