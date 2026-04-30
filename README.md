# 🏋️ Shivalik Vyamshala — Gym Management System

> **शिवालिक व्यामशाला** | स्वस्थ रहो, मजबूत रहो 💪

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Built by Harshit Gupta](https://img.shields.io/badge/built%20by-Harshit%20Gupta-22A845.svg?logo=github)](https://github.com/ethharshit)

A complete multi-branch gym management system with web admin panel, mobile app for customers, REST API backend, and PostgreSQL database — all dockerized for one-command deployment.

📍 **Built for:** Shivalik Vyamshala (3 branches in Ambala, Haryana, India)
🌟 **Production-ready:** 87 source files · 80+ API endpoints · 31 DB tables · 5 user roles

---

## ⚡ Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/shivalik-vyamshala.git
cd shivalik-vyamshala
cp .env.example .env
docker compose up -d --build

# Open http://localhost:3000
# Login: 9999999999 / OTP: 123456
```

→ **Different OS?** See [`docs/INSTALL.md`](./docs/INSTALL.md) for Windows / macOS / Linux instructions.

---

## 📖 Documentation Index

**Start here:**

| Document | Purpose |
|----------|---------|
| **[HANDOVER.md](./HANDOVER.md)** | 👈 **Read this first** — main customer delivery doc |
| [QUICKSTART.md](./QUICKSTART.md) | 5-minute local setup |
| [docs/INSTALL.md](./docs/INSTALL.md) | 💻 Install on Windows / macOS / Linux |
| [docs/USER_GUIDE.md](./docs/USER_GUIDE.md) | How to use each role |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Production server setup |
| [docs/TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md) | Common issues & fixes |
| [docs/FEATURES.md](./docs/FEATURES.md) | Complete feature list |
| [docs/SECURITY_AUDIT.md](./docs/SECURITY_AUDIT.md) | Security review |
| [CHANGELOG.md](./CHANGELOG.md) | Version history |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | How to contribute |
| [GITHUB_SETUP.md](./GITHUB_SETUP.md) | How to publish on GitHub |

---

## 🎯 What This Project Includes

| Component | Tech Stack | Purpose |
|-----------|-----------|---------|
| **Backend API** | Node.js + Express + PostgreSQL | REST API for all operations |
| **Web Admin** | React + Vite | Admin / Manager / Receptionist panel |
| **Mobile App** | React Native | Customer-facing app (Android + iOS) |
| **Database** | PostgreSQL 15 | All data storage |
| **Docker Setup** | docker-compose | One-command deployment |

## ✅ Features Implemented

### Backend
- ✅ OTP-based authentication (JWT access + refresh tokens)
- ✅ Role-based access control (Admin, Manager, Receptionist, Trainer, Customer)
- ✅ Multi-branch isolation (each role sees only their branch's data)
- ✅ Member management with admin approval flow
- ✅ Pricing management with **price snapshot** (past payments never affected by price changes)
- ✅ Payment recording with multiple payment modes (Cash/UPI/Card)
- ✅ BMI tracking with full history
- ✅ Diet chart management (paid service - locked until fee paid)
- ✅ **Streak system with freeze passes** (2/month, auto-resets)
- ✅ **Smart streak tracking** (auto-detects broken streaks, personal bests)
- ✅ **Sunday auto-rest** — gym is off Sundays, streak doesn't break (Sat → Mon continues)
- ✅ **Calendar heatmap** (monthly attendance visualization)
- ✅ **Personal stats** (rank, consistency rate, total visits)
- ✅ **Auto-trigger motivational messages** at milestones
- ✅ **Trainer-customer messaging system**
- ✅ **Quote of the day** (deterministic daily quote)
- ✅ **Exercise logging** (trainer feature)
- ✅ Badges system (7 milestone badges from 3-180 days)
- ✅ Branch leaderboard with rankings
- ✅ Dashboard stats (today's collection, expiring members, etc.)
- ✅ Audit logging
- ✅ Rate limiting & security middleware

### Web Admin Panel
- ✅ Login with OTP
- ✅ Dashboard with quote of the day + role-aware stats
- ✅ Members list with search & filters
- ✅ Add new member with auto-BMI calculation
- ✅ **Member detail with streak stats, badges, message history**
- ✅ **Send motivational messages to members**
- ✅ **Branch leaderboard view**
- ✅ Pending approvals queue (admin)
- ✅ Record payment with live price preview
- ✅ Branch management (admin)
- ✅ Pricing management with reason-required edits (admin)
- ✅ Full black theme matching logo aesthetic

### Mobile App (Customer)
- ✅ OTP login
- ✅ **Rich dashboard** with quote, streak hero, stats grid, alerts
- ✅ **Streak-at-risk warnings**
- ✅ **Freeze pass UI** (use to save streak when missing days)
- ✅ **Personal best celebrations**
- ✅ **Calendar/heatmap screen** (visual monthly attendance)
- ✅ **Branch leaderboard** with your rank highlighted
- ✅ **Messages inbox** (auto-system + trainer messages)
- ✅ Earned badges + next badge progress bar
- ✅ BMI progress with history
- ✅ Diet chart viewer (locked if unpaid)
- ✅ Payment history

## ⚠️ Not Yet Implemented (Future Work)

- WhatsApp integration (Wati.io stubs in place)
- Progress photo upload
- Festival posters & offers UI
- Locker assignment
- Group classes
- Push notifications
- Member referral system
- Staff salary/attendance
- Equipment maintenance
- Customer feedback

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Docker** & **docker-compose** installed
- **Linux/macOS/Windows** with Docker Desktop

### Steps

```bash
# 1. Clone or extract this project
cd shivalik-vyamshala

# 2. Copy environment template
cp .env.example .env

# 3. Edit .env (IMPORTANT — change passwords for production!)
nano .env
# or: notepad .env (Windows)

# 4. Start everything with one command
docker-compose up -d

# 5. Wait ~30 seconds for database to initialize, then check logs:
docker-compose logs -f backend
```

That's it! Access the system at:

- **Web Admin**: http://localhost:3000
- **API**: http://localhost:4000
- **Health Check**: http://localhost:4000/health

### Default Login (Dev Mode)

```
Phone: 9999999999
OTP:   123456
```

The default user is **Admin** with full access. Use the admin to:
1. Create branches (or use the 3 pre-seeded ones)
2. Add staff members (managers, receptionists, trainers)
3. Adjust pricing if needed
4. Receptionists can then start adding members

---

## 🌐 Production Deployment Guide (Cloud Server)

### Recommended: DigitalOcean Droplet (~₹500/month)

**Why this is best for you:**
- ✅ Always online (no power-cut issues)
- ✅ Accessible from all 3 branches simultaneously
- ✅ Customer mobile apps work from anywhere
- ✅ Automatic backups
- ✅ Full control of your data

### Step 1: Get a Server

Sign up at https://digitalocean.com (or AWS, Vultr, Linode):

1. Create a **Droplet**
2. Choose **Ubuntu 24.04 LTS**
3. **2GB RAM** minimum (₹500/month plan is enough)
4. Choose **Bangalore** datacenter (lowest latency from India)
5. Add SSH key for secure login

### Step 2: Connect & Install Docker

```bash
# Connect to your server
ssh root@YOUR_SERVER_IP

# Update system
apt update && apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh

# Install docker-compose
apt install docker-compose-plugin -y

# Verify
docker --version
docker compose version
```

### Step 3: Upload Project

**Option A: Using SCP (from your computer):**
```bash
scp -r ./shivalik-vyamshala root@YOUR_SERVER_IP:/opt/
```

**Option B: Using Git** (if you push to GitHub):
```bash
ssh root@YOUR_SERVER_IP
cd /opt
git clone YOUR_REPO_URL shivalik-vyamshala
```

### Step 4: Configure Environment

```bash
cd /opt/shivalik-vyamshala
cp .env.example .env
nano .env
```

**Critical changes for production:**
```bash
NODE_ENV=production
DB_PASSWORD=<generate strong password: openssl rand -base64 24>
JWT_SECRET=<generate: openssl rand -base64 48>
JWT_REFRESH_SECRET=<generate: openssl rand -base64 48>
OTP_DEV_MODE=false  # disable when SMS gateway is ready
CORS_ORIGIN=http://YOUR_SERVER_IP:3000
```

### Step 5: Deploy

```bash
# Build & start everything
docker compose up -d

# Check status
docker compose ps

# View logs
docker compose logs -f
```

**Note on database migrations:** When using `docker compose`, the PostgreSQL container automatically loads ALL `*.sql` files from `./database/` in alphabetical order on first start. No manual step needed.

**For non-Docker deployments** (running PostgreSQL directly), load migrations in order:

```bash
for f in database/01_schema.sql database/02_seed.sql database/03_extras.sql database/04_extras_v3.sql database/05_security.sql; do
  psql -U svg_user -d shivalik_vyamshala -f "$f"
done
```

⚠️ **Important:** All five migrations must be loaded. Skipping `05_security.sql` will break OTP login (the `refresh_tokens` table is required by the auth controller).

Access the system:
- Web Admin: `http://YOUR_SERVER_IP:3000`
- API: `http://YOUR_SERVER_IP:4000`

### Step 6: (Recommended) Set up HTTPS with Domain

1. Buy a domain (e.g., `shivalikvyamshala.com`)
2. Point DNS A-records to your server IP:
   - `app.shivalikvyamshala.com` → admin panel
   - `api.shivalikvyamshala.com` → API
3. Install Nginx + Certbot for HTTPS:

```bash
apt install nginx certbot python3-certbot-nginx -y

# Create Nginx configs (see /docs/nginx-config.md)
# Then run:
certbot --nginx -d app.shivalikvyamshala.com -d api.shivalikvyamshala.com
```

### Step 7: Set up Auto-Backup

```bash
# Create backup script
cat > /opt/svg-backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d-%H%M%S)
mkdir -p /opt/backups
docker exec svg-postgres pg_dump -U svg_user shivalik_vyamshala > /opt/backups/db-$DATE.sql
# Keep only last 30 days
find /opt/backups -name "db-*.sql" -mtime +30 -delete
EOF

chmod +x /opt/svg-backup.sh

# Run daily at 2 AM
echo "0 2 * * * /opt/svg-backup.sh" | crontab -
```

### Step 8: Update SMS/WhatsApp (When Ready)

1. Sign up at https://wati.io or https://msg91.com
2. Get API key
3. Add to `.env`:
   ```
   OTP_DEV_MODE=false
   WHATSAPP_ENABLED=true
   WHATSAPP_API_KEY=your_key
   WHATSAPP_API_URL=https://api.wati.io/...
   ```
4. Update OTP service in `backend/src/services/otp.js` to call the SMS gateway

---

## 📱 Building Mobile APK

The React Native app source is in `/mobile`. To produce an actual `.apk` file:

### What you need:
- A computer with **Android Studio** installed
- **JDK 17**
- **Node.js 18+**

### Steps:

```bash
cd mobile

# 1. Install dependencies
npm install

# 2. IMPORTANT: Edit src/services/api.js
# Change API_BASE to your deployed backend URL:
# const API_BASE = 'https://api.shivalikvyamshala.com/api';

# 3. The android/ folder needs to be initialized (one-time only)
# If missing, do this in a separate folder:
#   npx react-native init ShivalikVyamshala
# Then copy ./android and ./ios folders here

# 4. Generate signing keystore (first time only)
cd android/app
keytool -genkeypair -v -storetype PKCS12 \
  -keystore svg-release.keystore \
  -alias svg-key -keyalg RSA -keysize 2048 -validity 10000
# Save the keystore file & passwords SAFELY!

# 5. Configure signing in android/gradle.properties
# Add:
#   SVG_UPLOAD_STORE_FILE=svg-release.keystore
#   SVG_UPLOAD_KEY_ALIAS=svg-key
#   SVG_UPLOAD_STORE_PASSWORD=...
#   SVG_UPLOAD_KEY_PASSWORD=...

# 6. Build release APK
cd android
./gradlew assembleRelease

# 7. APK is at:
# android/app/build/outputs/apk/release/app-release.apk

# 8. Distribute the APK
#    - Direct: Send to members via WhatsApp/Email; they enable "Install from unknown sources"
#    - Google Play: Build .aab with `./gradlew bundleRelease` and upload to Play Console
```

### iOS App (Mac required):

```bash
cd mobile
npm install

cd ios
pod install

open ShivalikVyamshala.xcworkspace

# In Xcode:
# 1. Select your team (Apple Developer Account required)
# 2. Product → Archive
# 3. Distribute → App Store Connect / Ad Hoc
```

> **Note**: iOS app distribution requires an **Apple Developer Account ($99/year)** and must go through App Store review (1-7 days).

---

## 🛠️ Common Operations

### View logs
```bash
docker compose logs -f                  # all services
docker compose logs -f backend          # just backend
docker compose logs -f postgres         # just database
```

### Restart services
```bash
docker compose restart backend
docker compose restart                  # restart all
```

### Stop everything
```bash
docker compose down                     # stop containers (data preserved)
docker compose down -v                  # stop AND delete data (DANGER!)
```

### Update code & redeploy
```bash
git pull                               # if using git
docker compose up -d --build          # rebuild & restart
```

### Access database
```bash
docker exec -it svg-postgres psql -U svg_user -d shivalik_vyamshala
```

### Manual backup
```bash
docker exec svg-postgres pg_dump -U svg_user shivalik_vyamshala > backup.sql
```

### Restore from backup
```bash
cat backup.sql | docker exec -i svg-postgres psql -U svg_user -d shivalik_vyamshala
```

---

## 📂 Project Structure

```
shivalik-vyamshala/
├── backend/                  # Node.js + Express API
│   ├── src/
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, error, etc.
│   │   ├── services/         # Business logic
│   │   ├── utils/            # Helpers
│   │   ├── routes/           # API routes
│   │   ├── config/           # Database, env
│   │   └── server.js         # Entry point
│   ├── Dockerfile
│   └── package.json
├── web-admin/                # React admin panel
│   ├── src/
│   │   ├── pages/            # Page components
│   │   ├── components/       # Reusable components
│   │   ├── services/         # API calls
│   │   ├── context/          # Auth context
│   │   └── App.jsx           # Router
│   ├── Dockerfile
│   ├── vite.config.js
│   └── package.json
├── mobile/                   # React Native customer app
│   ├── src/
│   │   ├── screens/          # Login, Dashboard, BMI, Diet, Payments
│   │   ├── navigation/       # Navigation setup
│   │   ├── services/         # API client
│   │   └── context/          # Auth context
│   ├── App.js
│   └── package.json
├── database/                 # SQL migrations (loaded in alphabetical order)
│   ├── 01_schema.sql         # Core tables & indexes
│   ├── 02_seed.sql           # Default data (branches, staff, pricing)
│   ├── 03_extras.sql         # Holidays, feedback tables
│   ├── 04_extras_v3.sql      # Guest passes, equipment, announcements
│   └── 05_security.sql       # ⚠️ CRITICAL: refresh_tokens table — required for OTP login
├── docs/                     # Additional docs
├── docker-compose.yml        # 🚀 One-command deploy
├── .env.example              # Environment template
└── README.md                 # This file
```

---

## 🔐 Security Checklist for Production

- [ ] Change `DB_PASSWORD` in `.env` (use `openssl rand -base64 24`)
- [ ] Change `JWT_SECRET` and `JWT_REFRESH_SECRET` (use `openssl rand -base64 48`)
- [ ] Set `OTP_DEV_MODE=false` after configuring SMS gateway
- [ ] Set `NODE_ENV=production`
- [ ] Set up HTTPS with Let's Encrypt (Certbot)
- [ ] Configure firewall: `ufw allow 22, 80, 443; ufw deny all else`
- [ ] Set up daily database backups
- [ ] Enable 2FA on your DigitalOcean / cloud account
- [ ] Don't expose port 5432 (PostgreSQL) to the internet
- [ ] Set strong CORS origins (no wildcards in prod)

---

## 🆘 Troubleshooting

### Database not initializing
```bash
docker compose down -v       # WIPE everything
docker compose up -d         # Start fresh
docker compose logs postgres
```

### Backend can't connect to database
Check `DB_HOST=postgres` in `.env` — it must be `postgres` (the service name), NOT `localhost`.

### Web admin shows blank page
Check browser console. Most likely the API URL is wrong. Edit `web-admin/vite.config.js` proxy target.

### Port 3000 / 4000 already in use
```bash
# Linux/Mac
sudo lsof -i :3000
sudo lsof -i :4000
# kill the process or change the port in docker-compose.yml
```

### Mobile app can't connect to API
- **Android emulator**: use `http://10.0.2.2:4000/api`
- **Physical device**: use your computer's IP `http://192.168.X.X:4000/api`
- **Production**: use `https://api.yourdomain.com/api`
- Make sure backend is reachable: `curl http://YOUR_IP:4000/health`

---

## 📞 What to Do Next

This is a **starter foundation**, ~40% of the planned features. To complete the system:

1. **Hire a Node.js + React developer** (₹40-80k/month in Tier 2 cities) for 4-6 weeks to:
   - Implement WhatsApp integration with Wati.io
   - Build remaining features: offers, posters, lockers, classes, etc.
   - Add progress photo upload
   - Push notifications
   - Polish UI/UX
   - Production testing

2. **Set up infrastructure**:
   - Domain & SSL certificate
   - SMS/WhatsApp gateway accounts
   - DigitalOcean / AWS server
   - Daily backups

3. **For mobile app**:
   - Sign up for Google Play Developer Account ($25 one-time)
   - Apple Developer Account if iOS needed ($99/year)

---

## 📜 License

MIT License — see [LICENSE](./LICENSE) for details.

Internal use: Shivalik Vyamshala — Karasan, Shahzadpur, Pathreri (Ambala, Haryana).

---

<div align="center">

### Built with ❤️ for **Shivalik Vyamshala**

by **[Harshit Gupta](https://github.com/ethharshit)**

*स्वस्थ रहो, मजबूत रहो* 💪

</div>
