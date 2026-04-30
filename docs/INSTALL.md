# 💻 Installation Guide — All Operating Systems

Step-by-step setup for running Shivalik Vyamshala on different operating systems.

---

## 🎯 Quick Decision — Which Path?

| Your situation | Recommended path |
|---|---|
| Testing locally on laptop (any OS) | **Docker Desktop** (easiest) |
| Production server | **Linux + Docker** |
| Want to develop / modify the code | Native install (Node.js + PostgreSQL) |
| Building mobile APK | Need Android Studio (Win/Mac/Linux) |
| Building iOS IPA | **Mac required** with Xcode |

---

## 🐳 The Easy Way: Docker Desktop (any OS)

Docker is the **recommended path** because everything works identically across Windows, macOS, and Linux.

### What you get with Docker
- PostgreSQL database (no manual install)
- Node.js backend (no version conflicts)
- React web admin (pre-built)
- All migrations auto-loaded
- One command to start/stop/update

### Install Docker Desktop

1. Go to https://www.docker.com/products/docker-desktop/
2. Download for your OS
3. Install and open Docker Desktop
4. Wait for the whale icon 🐋 in your system tray to be green

**Minimum requirements:**
- 4 GB RAM (8 GB recommended)
- 64-bit OS
- Virtualization enabled in BIOS (usually default)

### Run the project

Once Docker is running:

```bash
# 1. Extract the project zip
unzip shivalik-vyamshala.zip
cd shivalik-vyamshala

# 2. Copy environment template
cp .env.example .env

# 3. Start everything (first time takes 3-5 minutes)
docker compose up -d --build

# 4. Open in browser
# http://localhost:3000

# Login: 9999999999 / OTP: 123456
```

That's it. Skip to **§ Common Commands** at the bottom of this doc.

---

# 🪟 Windows 10/11

## Option A: Docker Desktop (recommended)

### 1. Install prerequisites

**Enable WSL2** (Windows Subsystem for Linux) — Docker needs this:

```powershell
# Open PowerShell as Administrator and run:
wsl --install

# Restart your computer when prompted
```

**Install Docker Desktop:**
1. Download: https://www.docker.com/products/docker-desktop/
2. Run installer → check "Use WSL 2 instead of Hyper-V" → Install
3. Restart computer when asked
4. Open Docker Desktop from Start menu
5. Wait until it shows "Engine running" (whale icon turns steady)

### 2. Get the project files

**Option 1: Using File Explorer**
1. Right-click `shivalik-vyamshala.zip` → "Extract All..."
2. Choose a destination like `C:\Projects\shivalik-vyamshala`
3. Open PowerShell or Command Prompt → navigate to that folder

**Option 2: Using PowerShell**
```powershell
# Open PowerShell
cd C:\Projects
Expand-Archive -Path .\shivalik-vyamshala.zip -DestinationPath .
cd shivalik-vyamshala
```

### 3. Run the application

```powershell
# Copy environment template
Copy-Item .env.example .env

# Start everything
docker compose up -d --build
```

Open http://localhost:3000 in your browser.

### 4. Stopping the app

```powershell
# Stop (data preserved)
docker compose down

# Start again
docker compose up -d
```

## Option B: Native Install on Windows (advanced)

For developers who want to modify the code without Docker.

### 1. Install Node.js

Download from https://nodejs.org → choose **LTS version (20.x)** → run installer.

Verify in PowerShell:
```powershell
node --version    # should show v20.x.x
npm --version
```

### 2. Install PostgreSQL

Download from https://www.postgresql.org/download/windows/ → run installer.

During install:
- **Password for `postgres` user:** Remember this!
- **Port:** keep default `5432`
- **Locale:** default

After install, open **pgAdmin 4** (came with PostgreSQL) and create:
- New database: `shivalik_vyamshala`
- New role/user: `svg_user` with password `changeme_strong_password` (or whatever you set in `.env`)

### 3. Load schemas

In pgAdmin → connect to `shivalik_vyamshala` database → Tools → Query Tool → load and execute these files in order:

```
database\01_schema.sql
database\02_seed.sql
database\03_extras.sql
database\04_extras_v3.sql
database\05_security.sql
```

OR via command line:

```powershell
# Open PowerShell, navigate to project root
cd shivalik-vyamshala

# Set password env var
$env:PGPASSWORD="changeme_strong_password"

# Run all migrations
foreach ($f in "database\01_schema.sql","database\02_seed.sql","database\03_extras.sql","database\04_extras_v3.sql","database\05_security.sql") {
  Write-Host "Loading $f..."
  & "C:\Program Files\PostgreSQL\16\bin\psql.exe" -h localhost -U svg_user -d shivalik_vyamshala -f $f
}
```

### 4. Start the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
notepad .env    # edit DB credentials to match what you set above
npm start
```

Backend now running at http://localhost:4000

### 5. Start the web admin

In a new PowerShell window:

```powershell
cd shivalik-vyamshala\web-admin
npm install
npm run dev
```

Web admin at http://localhost:3000.

---

# 🍎 macOS (Intel & Apple Silicon)

## Option A: Docker Desktop (recommended)

### 1. Install Docker Desktop

```bash
# Easiest: via Homebrew (if you have it)
brew install --cask docker

# OR download directly:
# https://www.docker.com/products/docker-desktop/
# Pick the right architecture: Apple Silicon (M1/M2/M3) or Intel
```

Open Docker Desktop from Applications → wait for "Docker is running" status.

### 2. Run the project

```bash
# Extract
unzip ~/Downloads/shivalik-vyamshala.zip -d ~/Projects/
cd ~/Projects/shivalik-vyamshala

# Configure
cp .env.example .env

# Start
docker compose up -d --build
```

Open http://localhost:3000 in Safari/Chrome.

## Option B: Native Install via Homebrew

### 1. Install Homebrew (if not installed)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 2. Install Node.js + PostgreSQL

```bash
brew install node@20 postgresql@16

# Start PostgreSQL
brew services start postgresql@16

# Verify
node --version       # should show v20.x.x
psql --version       # should show 16.x
```

### 3. Set up database

```bash
# Create user and database
createuser -s svg_user
createdb -O svg_user shivalik_vyamshala
psql -d shivalik_vyamshala -c "ALTER USER svg_user WITH PASSWORD 'changeme_strong_password';"

# Load all migrations
cd shivalik-vyamshala
for f in database/01_schema.sql database/02_seed.sql database/03_extras.sql database/04_extras_v3.sql database/05_security.sql; do
  echo "Loading $f..."
  PGPASSWORD=changeme_strong_password psql -h localhost -U svg_user -d shivalik_vyamshala -f "$f"
done
```

### 4. Run backend + web admin

```bash
# Terminal 1: Backend
cd backend
npm install
cp .env.example .env
# Edit .env if needed: nano .env
npm start

# Terminal 2: Web admin
cd ../web-admin
npm install
npm run dev
```

### Apple Silicon (M1/M2/M3) note

If `npm install` fails for native modules:

```bash
# Force native ARM64 install
arch -arm64 npm install

# Or for x86 emulation:
arch -x86_64 npm install
```

---

# 🐧 Linux — Ubuntu / Debian

This is the **recommended OS for production servers**.

## Option A: Docker (recommended)

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add yourself to docker group (so you don't need sudo)
sudo usermod -aG docker $USER
# Log out and back in for this to take effect

# Verify
docker --version
docker compose version
```

Then:

```bash
unzip shivalik-vyamshala.zip
cd shivalik-vyamshala
cp .env.example .env
docker compose up -d --build
```

For production servers, also run:

```bash
chmod +x scripts/setup-server.sh
sudo ./scripts/setup-server.sh
```

This sets up firewall, fail2ban, daily backups, and security updates.

## Option B: Native Install (Ubuntu / Debian)

### 1. Install Node.js 20

```bash
# Use NodeSource repository for latest LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt install -y nodejs

# Verify
node --version    # v20.x.x
npm --version
```

### 2. Install PostgreSQL

```bash
sudo apt install -y postgresql postgresql-contrib

# Start it
sudo systemctl enable --now postgresql

# Switch to postgres user and create DB
sudo -u postgres psql <<EOF
CREATE USER svg_user WITH PASSWORD 'changeme_strong_password';
ALTER USER svg_user CREATEDB;
CREATE DATABASE shivalik_vyamshala OWNER svg_user;
EOF
```

### 3. Load migrations

```bash
cd shivalik-vyamshala
for f in database/01_schema.sql database/02_seed.sql database/03_extras.sql database/04_extras_v3.sql database/05_security.sql; do
  echo "Loading $f..."
  PGPASSWORD=changeme_strong_password psql -h localhost -U svg_user -d shivalik_vyamshala -f "$f"
done
```

### 4. Backend + Web admin

```bash
# Backend (terminal 1)
cd backend
npm install
cp .env.example .env
nano .env    # edit DB password to match
npm start

# Web admin (terminal 2)
cd web-admin
npm install
npm run dev
```

---

# 🐧 Linux — RHEL / CentOS / Rocky / Fedora

## Option A: Docker

```bash
# Install Docker
sudo dnf install -y dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

sudo systemctl enable --now docker
sudo usermod -aG docker $USER
# Log out and back in
```

Then:
```bash
cd shivalik-vyamshala
cp .env.example .env
docker compose up -d --build
```

## Option B: Native

### Install Node.js 20

```bash
# NodeSource repo
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs
```

### Install PostgreSQL 16

```bash
# Add PostgreSQL repo
sudo dnf install -y https://download.postgresql.org/pub/repos/yum/reporpms/EL-9-x86_64/pgdg-redhat-repo-latest.noarch.rpm

# Disable default postgres module
sudo dnf -qy module disable postgresql

# Install
sudo dnf install -y postgresql16-server postgresql16-contrib

# Initialize
sudo /usr/pgsql-16/bin/postgresql-16-setup initdb
sudo systemctl enable --now postgresql-16

# Configure (similar to Ubuntu instructions above)
sudo -u postgres psql <<EOF
CREATE USER svg_user WITH PASSWORD 'changeme_strong_password';
ALTER USER svg_user CREATEDB;
CREATE DATABASE shivalik_vyamshala OWNER svg_user;
EOF
```

Then proceed identically to Ubuntu instructions for migrations and backend/web-admin.

---

# 🐧 Linux — Arch / Manjaro

```bash
# Install everything
sudo pacman -S nodejs-lts-iron npm postgresql docker docker-compose

# Initialize PostgreSQL
sudo -u postgres initdb -D /var/lib/postgres/data
sudo systemctl enable --now postgresql docker

# Add yourself to docker group
sudo usermod -aG docker $USER
```

Use Docker path identically to Ubuntu instructions.

---

# 📱 Mobile App Development Environment

The mobile app requires additional tools to BUILD APK/IPA files. **You don't need this if you only want to run the backend and web admin.**

## For Android APK (any OS)

### 1. Install Android Studio
https://developer.android.com/studio → download for your OS

### 2. Install Java 17 (JDK)

| OS | Command |
|---|---|
| Windows | Download from https://adoptium.net |
| macOS | `brew install openjdk@17` |
| Ubuntu | `sudo apt install -y openjdk-17-jdk` |
| Fedora | `sudo dnf install -y java-17-openjdk-devel` |

### 3. Set environment variables

**Windows (PowerShell as admin):**
```powershell
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
[Environment]::SetEnvironmentVariable("Path", "$env:Path;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator", "User")
```

**macOS / Linux (~/.bashrc or ~/.zshrc):**
```bash
export ANDROID_HOME=$HOME/Library/Android/sdk    # mac
# or: export ANDROID_HOME=$HOME/Android/Sdk      # linux
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### 4. Build APK

```bash
cd mobile
npm install

cd android
./gradlew assembleRelease   # Linux/Mac
# OR
gradlew.bat assembleRelease  # Windows

# APK ends up at:
# android/app/build/outputs/apk/release/app-release.apk
```

## For iOS IPA (Mac ONLY)

iOS development requires:
- macOS
- Xcode 15+ (free from App Store)
- Apple Developer account ($99/year — for distribution)
- iOS device or simulator

```bash
# Install CocoaPods
sudo gem install cocoapods

# Install iOS deps
cd mobile/ios
pod install

# Open in Xcode
open ShivalikVyamshala.xcworkspace

# In Xcode:
# 1. Select your team in Signing & Capabilities
# 2. Choose your device or "Any iOS Device" for archive
# 3. Product → Archive
# 4. Distribute App → App Store Connect
```

---

# 🌐 Common Commands (after install)

These work on any OS once Docker is running:

```bash
# Start everything
docker compose up -d

# Stop (data preserved)
docker compose down

# Restart just one service
docker compose restart backend

# View logs
docker compose logs -f backend
docker compose logs --tail 50 web-admin

# Reset everything (⚠️ deletes all data)
docker compose down -v
docker compose up -d

# Update after pulling new code
docker compose down
docker compose up -d --build

# Health check
./scripts/healthcheck.sh

# Backup database
./scripts/backup.sh

# Restore from backup
./scripts/restore.sh backups/backup-2026-04-29-080000.sql.gz
```

For Windows users running scripts, use **Git Bash** or **WSL2 terminal** since they're shell scripts:

```bash
# Install Git Bash (comes with Git for Windows): https://git-scm.com/download/win
# Right-click in folder → "Git Bash Here" → run scripts
./scripts/healthcheck.sh
```

---

# 🚨 Common Installation Issues

## "Port 3000 / 4000 / 5432 already in use"

Something else is using these ports. Find and stop it:

**Windows (PowerShell):**
```powershell
netstat -ano | findstr :3000
# Find PID, then:
taskkill /PID <PID> /F
```

**macOS / Linux:**
```bash
lsof -i :3000      # find what's using it
kill <PID>
```

OR change the ports in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"   # change left side to any free port
```

## "Docker daemon not running"

- **Windows/Mac:** Open Docker Desktop manually, wait for green icon
- **Linux:** `sudo systemctl start docker`

## "Cannot connect to database" / "ECONNREFUSED"

For Docker users:
```bash
# Wait 30 seconds — first start takes time
docker compose logs postgres

# If still failing:
docker compose down -v
docker compose up -d
```

For native installs:
```bash
# Make sure PostgreSQL is running
# Windows: Services → PostgreSQL → Start
# Mac: brew services start postgresql@16
# Linux: sudo systemctl start postgresql
```

## "npm install" fails

```bash
# Clear cache and retry
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

# If on Apple Silicon and native modules fail:
arch -arm64 npm install
```

## Web admin shows blank page

```bash
# Force rebuild
docker compose down
docker compose build --no-cache web-admin
docker compose up -d
```

## OTP login fails

This usually means the `refresh_tokens` migration didn't load.

**Docker:** Migrations auto-load. Try:
```bash
docker compose down -v   # ⚠️ deletes data
docker compose up -d
```

**Native:** Manually load `database/05_security.sql`:
```bash
PGPASSWORD=<your-password> psql -h localhost -U svg_user -d shivalik_vyamshala -f database/05_security.sql
```

---

# ✅ Verification After Install

Run these to make sure everything is working:

```bash
# 1. Backend responding?
curl http://localhost:4000/health
# Expected: {"status":"ok","env":"development"}

# 2. Web admin loading?
curl -I http://localhost:3000
# Expected: HTTP/1.1 200 OK

# 3. Database has all tables?
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "\dt" | grep -c table
# Expected: 31 (or higher)

# 4. Can you log in?
# Open http://localhost:3000 → enter 9999999999 → enter 123456
# Expected: Admin dashboard appears
```

If all 4 work, you're good to go!

---

# 📞 Need Help?

| Issue | Where to look |
|---|---|
| OS-specific install issue | This document § Common Installation Issues |
| App-level error after install | `docs/TROUBLESHOOTING.md` |
| Production deployment | `docs/DEPLOYMENT.md` |
| Want to use the app | `docs/USER_GUIDE.md` |

---

*Tested on Windows 11, macOS Sonoma (Intel + M2), Ubuntu 22.04, Ubuntu 24.04, Fedora 40, and Rocky Linux 9.*
