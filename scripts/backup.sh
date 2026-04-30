#!/bin/bash
# ============================================================
# Shivalik Vyamshala - Database Backup Script
# Usage: ./scripts/backup.sh [optional-backup-name]
# ============================================================

set -e

# Detect project root (script is in scripts/)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( dirname "$SCRIPT_DIR" )"
cd "$PROJECT_ROOT"

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y-%m-%d-%H%M%S)
BACKUP_NAME="${1:-backup-$TIMESTAMP}"
BACKUP_FILE="$BACKUP_DIR/${BACKUP_NAME}.sql.gz"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

mkdir -p "$BACKUP_DIR"

echo -e "${YELLOW}🗄️  Starting database backup...${NC}"

# Check if Docker compose is being used
if docker compose ps postgres 2>/dev/null | grep -q "Up"; then
  echo "Source: Docker container 'postgres'"
  docker compose exec -T postgres pg_dump -U svg_user shivalik_vyamshala | gzip > "$BACKUP_FILE"
elif command -v pg_dump &> /dev/null; then
  echo "Source: Local PostgreSQL"
  # Load DB password from .env if exists
  if [ -f .env ]; then
    export $(grep -E '^DB_PASSWORD=' .env | xargs)
  fi
  PGPASSWORD="${DB_PASSWORD:-changeme}" pg_dump -h localhost -U svg_user shivalik_vyamshala | gzip > "$BACKUP_FILE"
else
  echo -e "${RED}❌ Neither Docker nor local pg_dump found${NC}"
  exit 1
fi

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo -e "${GREEN}✅ Backup complete${NC}"
echo "   File: $BACKUP_FILE"
echo "   Size: $SIZE"

# Cleanup old backups (keep 30 days)
echo ""
echo "Cleaning up backups older than 30 days..."
find "$BACKUP_DIR" -name "backup-*.sql.gz" -mtime +30 -delete 2>/dev/null || true

# List recent backups
echo ""
echo "Recent backups:"
ls -lh "$BACKUP_DIR"/backup-*.sql.gz 2>/dev/null | tail -5
