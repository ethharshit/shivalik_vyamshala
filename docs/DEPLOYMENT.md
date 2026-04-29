# 🚀 Production Deployment Guide

Complete step-by-step guide to deploy Shivalik Vyamshala on a cloud server.

---

## 🏗️ Architecture (Production)

```
                 ┌──────────────────┐
                 │   Internet       │
                 └────────┬─────────┘
                          │
                 ┌────────▼─────────┐
                 │   Nginx (443)    │ ◄── SSL via Let's Encrypt
                 │   Reverse Proxy  │
                 └────────┬─────────┘
                          │
              ┌───────────┴───────────┐
              │                       │
      ┌───────▼──────┐       ┌────────▼─────────┐
      │  Web Admin   │       │    Backend API   │
      │  (Vite SPA)  │       │   (Node + PG)    │
      │   port 3000  │       │    port 4000     │
      └──────────────┘       └────────┬─────────┘
                                      │
                              ┌───────▼────────┐
                              │  PostgreSQL    │
                              │   port 5432    │
                              └────────────────┘

Mobile App (React Native) → Backend API directly
```

---

## 1️⃣ Server Provisioning

### Recommended: DigitalOcean

**Sizing (for 3 branches, ~500 active members):**
- **Droplet:** Regular droplet (Premium AMD)
- **CPU:** 2 vCPU
- **RAM:** 4 GB
- **Storage:** 80 GB SSD
- **Region:** Bangalore (BLR1) for low latency in India
- **Cost:** ~₹1500/month

For smaller usage (1 branch, ~100 members), the basic 1 vCPU / 2 GB / ₹500/month plan works fine.

**Provider alternatives:**
- AWS EC2 (t3.small)
- Google Cloud (e2-small)
- Hetzner Cloud (CX21) — cheapest, EU-based

### Server OS

Ubuntu 22.04 LTS or 24.04 LTS recommended.

---

## 2️⃣ Initial Server Setup

SSH into your server as root:

```bash
ssh root@YOUR_SERVER_IP
```

### Run the setup script

```bash
# Clone or upload the project to the server
git clone <your-git-repo> /opt/shivalik-vyamshala
# OR upload the zip:
# scp shivalik-vyamshala.zip root@YOUR_SERVER_IP:/opt/
# unzip -d /opt/ /opt/shivalik-vyamshala.zip

cd /opt/shivalik-vyamshala
chmod +x scripts/*.sh

# Run the automated setup (installs Docker, ufw, fail2ban, etc.)
./scripts/setup-server.sh
```

This installs:
- Docker + Docker Compose
- ufw (firewall) — opens 22, 80, 443
- fail2ban (intrusion prevention)
- Automatic security updates
- Daily backup cron

### Manual setup (if you don't trust scripts)

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker

# Install Docker Compose plugin (already included in modern Docker)
docker compose version  # verify

# Firewall
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
```

---

## 3️⃣ Configure Environment

```bash
cd /opt/shivalik-vyamshala
cp .env.example .env
```

### Generate strong secrets

```bash
# Generate three different strong values
openssl rand -base64 48   # use as JWT_SECRET
openssl rand -base64 48   # use as JWT_REFRESH_SECRET (must be different)
openssl rand -base64 24   # use as DB_PASSWORD
```

### Edit .env

```bash
nano .env
```

Required changes:

```env
NODE_ENV=production

# Database — paste output of openssl rand
DB_PASSWORD=<paste-generated-24-char-password>

# JWT — paste TWO DIFFERENT values from openssl rand
JWT_SECRET=<paste-generated-48-char-1>
JWT_REFRESH_SECRET=<paste-generated-48-char-2>

# OTP — disable dev mode for production
OTP_DEV_MODE=false
# Configure SMS gateway (see § Integrations below)

# CORS — your actual domain (or server IP if no domain yet)
CORS_ORIGIN=https://admin.shivalikvyamshala.in

# Performance tunables (defaults shown — uncomment to override)
# CLUSTER_WORKERS=4              # default = number of CPU cores
# RATE_LIMIT_GENERAL=2000        # requests per IP per 15 min
# RATE_LIMIT_AUTH=30
# DB_POOL_MAX=40
```

⚠️ **The backend will refuse to start if any of these still contain placeholder values like `replace_me_*` or weak passwords.**

---

## 4️⃣ Start the Application

```bash
cd /opt/shivalik-vyamshala
docker compose up -d --build
```

First-time build takes 5-10 minutes (downloads Node, PostgreSQL, builds React).

### Verify it's running

```bash
docker compose ps
# All three services should show "Up" / "healthy"

# Check backend health
curl http://localhost:4000/health
# Should return: {"status":"ok","env":"production"}

# Check logs for errors
docker compose logs --tail 50 backend
```

### Database migrations

When using Docker Compose, all `database/*.sql` files load automatically on first startup in alphabetical order. **No manual step needed.**

For non-Docker deployments:

```bash
for f in database/01_schema.sql database/02_seed.sql database/03_extras.sql database/04_extras_v3.sql database/05_security.sql; do
  PGPASSWORD="$DB_PASSWORD" psql -h localhost -U svg_user -d shivalik_vyamshala -f "$f"
done
```

---

## 5️⃣ Domain & SSL Setup

### Point your domain

In your domain registrar (GoDaddy, Namecheap, etc.):

```
Type: A
Host: admin (or @ for root domain)
Value: YOUR_SERVER_IP
TTL: 300
```

Wait 5-30 minutes for DNS propagation.

### Install Nginx

```bash
apt install -y nginx
```

### Configure reverse proxy

Create `/etc/nginx/sites-available/shivalik-vyamshala`:

```nginx
# Backend API
server {
    listen 80;
    server_name api.shivalikvyamshala.in;

    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for long-running requests
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
}

# Web Admin Panel
server {
    listen 80;
    server_name admin.shivalikvyamshala.in;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Activate it:

```bash
ln -s /etc/nginx/sites-available/shivalik-vyamshala /etc/nginx/sites-enabled/
nginx -t                      # verify config
systemctl reload nginx
```

### Get SSL certificates (free, via Let's Encrypt)

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d api.shivalikvyamshala.in -d admin.shivalikvyamshala.in
# Follow prompts. Choose option 2 (redirect HTTP to HTTPS)
```

Certificates auto-renew via cron.

---

## 6️⃣ Update Mobile App

The mobile app needs to point to your production API:

```bash
# Edit mobile/src/services/api.js
nano mobile/src/services/api.js
```

Change:
```javascript
const API_URL = 'http://localhost:4000/api';
```

To:
```javascript
const API_URL = 'https://api.shivalikvyamshala.in/api';
```

Then build the APK / IPA (see § Mobile Build below).

---

## 7️⃣ Integrations (when ready)

### WhatsApp Messages — Wati.io

1. Sign up at https://wati.io (~₹1500/month for starter)
2. Get your API key from Settings → Application
3. Add to `.env`:
```env
WHATSAPP_ENABLED=true
WHATSAPP_API_KEY=<your-wati-api-key>
WHATSAPP_API_URL=https://live-server-XXXXX.wati.io
```
4. Restart: `docker compose restart backend`

### SMS OTP — MSG91 (alternative to WhatsApp)

1. Sign up at https://msg91.com (~₹0.15/SMS)
2. Get DLT-approved template (mandatory in India)
3. Add to `.env`:
```env
OTP_DEV_MODE=false
SMS_GATEWAY=msg91
SMS_API_KEY=<your-msg91-key>
SMS_TEMPLATE_ID=<your-template-id>
```

### Push Notifications — Firebase

1. Create Firebase project at https://console.firebase.google.com
2. Add Android & iOS apps to it
3. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
4. Place in `mobile/android/app/` and `mobile/ios/` respectively
5. Get FCM server key, add to `.env`:
```env
FCM_SERVER_KEY=<your-fcm-key>
```

### Image Uploads — Cloudflare R2

1. Sign up at https://dash.cloudflare.com → R2
2. Create bucket: `shivalik-vyamshala-photos`
3. Generate API token (read+write to bucket)
4. Add to `.env`:
```env
R2_ACCOUNT_ID=<your-account-id>
R2_ACCESS_KEY_ID=<your-key>
R2_SECRET_ACCESS_KEY=<your-secret>
R2_BUCKET=shivalik-vyamshala-photos
```

---

## 8️⃣ Mobile App Build

### Android APK

Requirements: JDK 17, Android SDK

```bash
cd mobile

# Install dependencies
npm install

# Configure signing key (one-time)
keytool -genkeypair -v -storetype PKCS12 \
  -keystore android/app/shivalik-release.keystore \
  -alias shivalik -keyalg RSA -keysize 2048 -validity 10000

# Edit android/gradle.properties:
# MYAPP_RELEASE_STORE_FILE=shivalik-release.keystore
# MYAPP_RELEASE_KEY_ALIAS=shivalik
# MYAPP_RELEASE_STORE_PASSWORD=<your-password>
# MYAPP_RELEASE_KEY_PASSWORD=<your-password>

# Build
cd android
./gradlew assembleRelease

# APK location:
# android/app/build/outputs/apk/release/app-release.apk
```

### Play Store Submission

1. Pay one-time $25 fee at https://play.google.com/console
2. Create new app
3. Upload APK (or AAB — preferred)
4. Fill out store listing (screenshots, description, icon)
5. Submit for review (takes 1-7 days)

### iOS IPA (requires Mac)

1. Apple Developer Program: $99/year
2. Open `mobile/ios/ShivalikVyamshala.xcworkspace` in Xcode
3. Configure signing in Project Settings
4. Product → Archive → Distribute → App Store Connect

---

## 9️⃣ Backups

The `setup-server.sh` script automatically configures daily backups. To manually back up:

```bash
./scripts/backup.sh
# Creates: backups/backup-YYYY-MM-DD-HHMMSS.sql.gz
```

To restore:

```bash
./scripts/restore.sh backups/backup-2026-04-29-080000.sql.gz
```

### Off-site backups (recommended)

Set up rsync to a separate server, or use a cloud backup service:

```bash
# Add to crontab (crontab -e):
0 3 * * * cd /opt/shivalik-vyamshala && ./scripts/backup.sh && rsync -az backups/ user@backup-server:/backups/shivalik/
```

---

## 🔟 Monitoring

### Basic uptime monitoring

Free options:
- **UptimeRobot** — https://uptimerobot.com (50 monitors free)
- **BetterUptime** — https://betteruptime.com (10 monitors free)

Configure them to ping `https://api.shivalikvyamshala.in/health` every 5 minutes.

### Server resource monitoring

```bash
# CPU/Memory snapshot
htop

# Disk usage
df -h

# Docker resource usage
docker stats
```

For continuous monitoring, consider Netdata (free, runs locally):
```bash
bash <(curl -SsL https://my-netdata.io/kickstart.sh)
# Access at http://YOUR_SERVER_IP:19999
```

---

## ✅ Pre-Launch Checklist

Before announcing the system to your customers, verify:

- [ ] All 5 SQL migrations loaded (check with `\dt` in psql — should show 31 tables)
- [ ] `NODE_ENV=production` set in .env
- [ ] `OTP_DEV_MODE=false` (real SMS gateway working)
- [ ] Strong `JWT_SECRET`, `JWT_REFRESH_SECRET`, `DB_PASSWORD` (no placeholders)
- [ ] HTTPS working (https://api... and https://admin... open without warnings)
- [ ] Default admin password changed (login as admin, change phone in DB)
- [ ] Branches set up correctly (or edited from Admin panel)
- [ ] Pricing plans reviewed (Admin → Pricing)
- [ ] At least 1 manager, 1 receptionist, 1 trainer added per branch
- [ ] WhatsApp gateway tested (send a test welcome message)
- [ ] Backup script working (`./scripts/backup.sh` runs without errors)
- [ ] Mobile app pointing to production URL
- [ ] APK signed and tested on physical Android device
- [ ] Test member added end-to-end (register → approve → record payment → check streak)

---

## 🆘 Troubleshooting Production Issues

See `docs/TROUBLESHOOTING.md` for common problems.

Quick diagnostic commands:

```bash
# Service status
docker compose ps

# Recent backend errors
docker compose logs --tail 100 backend | grep -i error

# Database connection test
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "SELECT 1"

# Restart everything cleanly
docker compose restart
```

---

## 📞 Production Support Tips

Keep these handy:
- Server credentials (SSH key, server IP)
- Domain registrar login
- DigitalOcean account
- Wati.io / SMS gateway credentials
- Firebase project access (if push enabled)
- Backup encryption passphrase (if encrypted)

Store these in a password manager (1Password, Bitwarden) — NOT in the codebase.

---

*Production-ready. Built to scale to 10,000+ members across multiple branches.*
