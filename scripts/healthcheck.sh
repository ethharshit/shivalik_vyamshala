#!/bin/bash
# ============================================================
# Shivalik Vyamshala - Health Check Script
# Tests all critical services and reports status
# ============================================================

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( dirname "$SCRIPT_DIR" )"
cd "$PROJECT_ROOT"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PASS=0
FAIL=0
WARN=0

check() {
  local LABEL="$1"
  local STATUS="$2"
  local DETAIL="$3"

  case "$STATUS" in
    ok)
      echo -e "${GREEN}✓${NC} $LABEL ${DETAIL:+— $DETAIL}"
      PASS=$((PASS + 1))
      ;;
    warn)
      echo -e "${YELLOW}⚠${NC} $LABEL ${DETAIL:+— $DETAIL}"
      WARN=$((WARN + 1))
      ;;
    fail)
      echo -e "${RED}✗${NC} $LABEL ${DETAIL:+— $DETAIL}"
      FAIL=$((FAIL + 1))
      ;;
  esac
}

echo "════════════════════════════════════════════"
echo " 🏥 Shivalik Vyamshala — Health Check"
echo "════════════════════════════════════════════"
echo ""

# === 1. Environment file ===
echo "📋 Configuration:"
if [ -f .env ]; then
  check ".env file exists" ok

  # Check critical secrets aren't placeholders
  if grep -q "replace_me" .env; then
    check "Secrets configured" warn "still contains 'replace_me' values"
  else
    check "Secrets configured" ok
  fi

  if grep -q "OTP_DEV_MODE=true" .env && grep -q "NODE_ENV=production" .env; then
    check "OTP mode" fail "OTP_DEV_MODE=true in production"
  fi
else
  check ".env file" fail "missing — copy from .env.example"
fi
echo ""

# === 2. Docker services ===
echo "🐳 Docker services:"
if command -v docker &> /dev/null && docker info &>/dev/null 2>&1; then
  check "Docker daemon" ok

  if [ -f docker-compose.yml ]; then
    # postgres
    if docker compose ps postgres 2>/dev/null | grep -qE "Up|running"; then
      check "PostgreSQL container" ok
    else
      check "PostgreSQL container" fail "not running"
    fi

    # backend
    if docker compose ps backend 2>/dev/null | grep -qE "Up|running"; then
      check "Backend container" ok
    else
      check "Backend container" fail "not running"
    fi

    # web-admin
    if docker compose ps web-admin 2>/dev/null | grep -qE "Up|running"; then
      check "Web admin container" ok
    else
      check "Web admin container" warn "not running (may be started separately)"
    fi
  fi
else
  check "Docker" warn "not running or unavailable (skipping container checks)"
fi
echo ""

# === 3. API Health ===
echo "🌐 API endpoints:"
HEALTH_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/health 2>/dev/null || echo "000")
if [ "$HEALTH_RESPONSE" = "200" ]; then
  check "Health endpoint" ok "200 OK"

  # Try OTP send
  OTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:4000/api/auth/send-otp \
    -H "Content-Type: application/json" \
    -d '{"phone":"9999999999","userType":"staff"}' 2>/dev/null || echo "000")
  if [ "$OTP_STATUS" = "200" ]; then
    check "OTP endpoint" ok
  elif [ "$OTP_STATUS" = "429" ]; then
    check "OTP endpoint" warn "rate limited (try again in 15 min)"
  else
    check "OTP endpoint" fail "got HTTP $OTP_STATUS"
  fi
else
  check "Health endpoint" fail "got HTTP $HEALTH_RESPONSE (backend not reachable)"
fi
echo ""

# === 4. Database ===
echo "🗄️  Database:"
if docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -c "SELECT 1" &>/dev/null; then
  check "Database connection" ok

  # Check critical tables
  TABLES=$(docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM pg_stat_user_tables;" 2>/dev/null || echo "0")
  if [ "$TABLES" -ge "30" ]; then
    check "Tables loaded" ok "$TABLES tables"
  elif [ "$TABLES" -ge "10" ]; then
    check "Tables loaded" warn "only $TABLES tables (some migrations missing)"
  else
    check "Tables loaded" fail "only $TABLES tables — migrations not loaded"
  fi

  # Check refresh_tokens (the migration that often gets missed)
  REFRESH_EXISTS=$(docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_name='refresh_tokens';" 2>/dev/null || echo "0")
  if [ "$REFRESH_EXISTS" = "1" ]; then
    check "refresh_tokens table" ok "(05_security.sql loaded)"
  else
    check "refresh_tokens table" fail "missing — load database/05_security.sql"
  fi

  # Check seed data
  BRANCHES=$(docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM branches;" 2>/dev/null || echo "0")
  if [ "$BRANCHES" -gt "0" ]; then
    check "Seed data" ok "$BRANCHES branches"
  else
    check "Seed data" warn "no branches — run 02_seed.sql"
  fi
else
  check "Database connection" fail "cannot connect"
fi
echo ""

# === 5. Disk space ===
echo "💾 System resources:"
DISK_USE=$(df -h / | tail -1 | awk '{print $5}' | tr -d '%')
if [ "$DISK_USE" -lt "80" ]; then
  check "Disk space" ok "${DISK_USE}% used"
elif [ "$DISK_USE" -lt "90" ]; then
  check "Disk space" warn "${DISK_USE}% used"
else
  check "Disk space" fail "${DISK_USE}% used — clean up urgently"
fi

if command -v free &> /dev/null; then
  MEM_AVAIL=$(free -m | awk '/^Mem:/ {print $7}')
  if [ "$MEM_AVAIL" -gt "500" ]; then
    check "Memory" ok "${MEM_AVAIL} MB available"
  else
    check "Memory" warn "${MEM_AVAIL} MB available (low)"
  fi
fi
echo ""

# === 6. Backups ===
echo "🗂️  Backups:"
if [ -d backups ] && [ -n "$(ls backups/backup-*.sql.gz 2>/dev/null)" ]; then
  LATEST=$(ls -t backups/backup-*.sql.gz | head -1)
  AGE_DAYS=$(( ( $(date +%s) - $(stat -c %Y "$LATEST" 2>/dev/null || stat -f %m "$LATEST") ) / 86400 ))
  if [ "$AGE_DAYS" -lt "2" ]; then
    check "Recent backup" ok "$(basename $LATEST), ${AGE_DAYS}d old"
  elif [ "$AGE_DAYS" -lt "7" ]; then
    check "Recent backup" warn "${AGE_DAYS} days old"
  else
    check "Recent backup" fail "${AGE_DAYS} days old — backups not running?"
  fi
else
  check "Backups" warn "no backups found — run ./scripts/backup.sh"
fi
echo ""

# === Summary ===
echo "════════════════════════════════════════════"
echo " Summary: ${GREEN}$PASS passed${NC}, ${YELLOW}$WARN warnings${NC}, ${RED}$FAIL failed${NC}"
echo "════════════════════════════════════════════"

if [ "$FAIL" -gt "0" ]; then
  echo ""
  echo -e "${RED}❌ Some checks failed. See docs/TROUBLESHOOTING.md${NC}"
  exit 1
elif [ "$WARN" -gt "0" ]; then
  echo ""
  echo -e "${YELLOW}⚠️  Some warnings — review above${NC}"
  exit 0
else
  echo ""
  echo -e "${GREEN}✅ All systems operational${NC}"
  exit 0
fi
