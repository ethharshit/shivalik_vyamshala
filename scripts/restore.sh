#!/bin/bash
# ============================================================
# Shivalik Vyamshala - Database Restore Script
# Usage: ./scripts/restore.sh <backup-file.sql.gz>
# ============================================================

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( dirname "$SCRIPT_DIR" )"
cd "$PROJECT_ROOT"

BACKUP_FILE="$1"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Validation
if [ -z "$BACKUP_FILE" ]; then
  echo -e "${RED}❌ Usage: $0 <backup-file.sql.gz>${NC}"
  echo ""
  echo "Available backups:"
  ls -lh ./backups/backup-*.sql.gz 2>/dev/null || echo "  (no backups found)"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo -e "${RED}❌ Backup file not found: $BACKUP_FILE${NC}"
  exit 1
fi

# Confirm destructive action
echo -e "${YELLOW}⚠️  WARNING: This will REPLACE all current data with the backup.${NC}"
echo "   Backup file: $BACKUP_FILE"
echo "   Size: $(du -h "$BACKUP_FILE" | cut -f1)"
echo ""
read -p "Type 'yes' to continue: " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
  echo "Aborted."
  exit 0
fi

echo ""
echo -e "${YELLOW}🔄 Restoring database...${NC}"

# Detect environment
if docker compose ps postgres 2>/dev/null | grep -q "Up"; then
  echo "Target: Docker container 'postgres'"

  # Stop backend so nothing writes during restore
  echo "Stopping backend service..."
  docker compose stop backend 2>/dev/null || true

  # Drop & recreate
  echo "Recreating database..."
  docker compose exec -T postgres psql -U svg_user -d postgres -c "DROP DATABASE IF EXISTS shivalik_vyamshala;"
  docker compose exec -T postgres psql -U svg_user -d postgres -c "CREATE DATABASE shivalik_vyamshala;"

  # Restore
  echo "Loading backup..."
  gunzip -c "$BACKUP_FILE" | docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala

  # Restart backend
  echo "Starting backend service..."
  docker compose start backend

elif command -v psql &> /dev/null; then
  echo "Target: Local PostgreSQL"

  if [ -f .env ]; then
    export $(grep -E '^DB_PASSWORD=' .env | xargs)
  fi

  PGPASSWORD="${DB_PASSWORD:-changeme}" psql -h localhost -U svg_user -d postgres -c "DROP DATABASE IF EXISTS shivalik_vyamshala;"
  PGPASSWORD="${DB_PASSWORD:-changeme}" psql -h localhost -U svg_user -d postgres -c "CREATE DATABASE shivalik_vyamshala;"
  gunzip -c "$BACKUP_FILE" | PGPASSWORD="${DB_PASSWORD:-changeme}" psql -h localhost -U svg_user -d shivalik_vyamshala
else
  echo -e "${RED}❌ Neither Docker nor local psql found${NC}"
  exit 1
fi

echo ""
echo -e "${GREEN}✅ Restore complete!${NC}"
echo ""
echo "Verifying restore..."

# Quick verification
if docker compose ps postgres 2>/dev/null | grep -q "Up"; then
  TABLES=$(docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM pg_stat_user_tables;")
  CUSTOMERS=$(docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM customers;" 2>/dev/null || echo "0")
else
  TABLES=$(PGPASSWORD="${DB_PASSWORD:-changeme}" psql -h localhost -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM pg_stat_user_tables;")
  CUSTOMERS=$(PGPASSWORD="${DB_PASSWORD:-changeme}" psql -h localhost -U svg_user -d shivalik_vyamshala -t -A -c "SELECT COUNT(*) FROM customers;" 2>/dev/null || echo "0")
fi

echo "   Tables: $TABLES"
echo "   Customers: $CUSTOMERS"

if [ "$TABLES" -lt "20" ]; then
  echo -e "${YELLOW}⚠️  Warning: Expected 30+ tables, found $TABLES${NC}"
  echo "   You may need to run database migrations:"
  echo "   docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -f /docker-entrypoint-initdb.d/05_security.sql"
fi
