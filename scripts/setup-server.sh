#!/bin/bash
# ============================================================
# Shivalik Vyamshala - Production Server Setup
# Run on a fresh Ubuntu 22.04 / 24.04 server as root
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Run as root: sudo $0${NC}"
  exit 1
fi

echo "════════════════════════════════════════════"
echo " 🚀 Shivalik Vyamshala — Server Setup"
echo "════════════════════════════════════════════"
echo ""
echo "This will install:"
echo "  - Docker + Docker Compose"
echo "  - ufw firewall (ports 22, 80, 443 only)"
echo "  - fail2ban (brute force protection)"
echo "  - Automatic security updates"
echo "  - Daily backup cron"
echo ""
read -p "Continue? (y/N) " CONFIRM
if [[ ! "$CONFIRM" =~ ^[yY] ]]; then
  echo "Aborted."
  exit 0
fi

# ============ System updates ============
echo ""
echo -e "${YELLOW}📦 Updating system packages...${NC}"
apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y -qq curl wget git ufw fail2ban unattended-upgrades

# ============ Docker ============
echo ""
echo -e "${YELLOW}🐳 Installing Docker...${NC}"
if ! command -v docker &> /dev/null; then
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
  echo -e "${GREEN}✓ Docker installed${NC}"
else
  echo -e "${GREEN}✓ Docker already installed${NC}"
fi

# Verify Docker Compose plugin
if ! docker compose version &> /dev/null; then
  echo "Installing Docker Compose plugin..."
  apt-get install -y docker-compose-plugin
fi

# ============ Firewall ============
echo ""
echo -e "${YELLOW}🛡️  Configuring firewall (ufw)...${NC}"
ufw --force reset > /dev/null
ufw default deny incoming > /dev/null
ufw default allow outgoing > /dev/null
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable
echo -e "${GREEN}✓ Firewall enabled (22, 80, 443 open)${NC}"

# ============ Fail2ban ============
echo ""
echo -e "${YELLOW}🚫 Configuring fail2ban...${NC}"
cat > /etc/fail2ban/jail.local <<EOF
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 5

[sshd]
enabled = true
EOF
systemctl enable --now fail2ban
echo -e "${GREEN}✓ fail2ban active${NC}"

# ============ Auto security updates ============
echo ""
echo -e "${YELLOW}🔄 Enabling automatic security updates...${NC}"
dpkg-reconfigure -fnoninteractive unattended-upgrades > /dev/null 2>&1 || true
echo -e "${GREEN}✓ Security updates will install automatically${NC}"

# ============ Daily backup cron ============
echo ""
echo -e "${YELLOW}📅 Setting up daily backups (3am)...${NC}"
PROJECT_DIR=$(pwd)
CRON_LINE="0 3 * * * cd $PROJECT_DIR && ./scripts/backup.sh >> /var/log/svg-backup.log 2>&1"
( crontab -l 2>/dev/null | grep -v "scripts/backup.sh" ; echo "$CRON_LINE" ) | crontab -
echo -e "${GREEN}✓ Cron entry added: backup at 3am daily${NC}"

# ============ swapfile (for small servers) ============
TOTAL_MEM=$(free -m | awk '/^Mem:/ {print $2}')
if [ "$TOTAL_MEM" -lt "4000" ] && [ ! -f /swapfile ]; then
  echo ""
  echo -e "${YELLOW}💾 Adding 2GB swap (low memory server)...${NC}"
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile > /dev/null
  swapon /swapfile
  echo "/swapfile none swap sw 0 0" >> /etc/fstab
  echo -e "${GREEN}✓ Swap added${NC}"
fi

# ============ Done ============
echo ""
echo "════════════════════════════════════════════"
echo -e "${GREEN} ✅ Server setup complete!${NC}"
echo "════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo ""
echo "1. Configure environment:"
echo "     cp .env.example .env"
echo "     nano .env  # set strong secrets"
echo ""
echo "2. Generate secrets:"
echo "     openssl rand -base64 48  # JWT_SECRET"
echo "     openssl rand -base64 48  # JWT_REFRESH_SECRET"
echo "     openssl rand -base64 24  # DB_PASSWORD"
echo ""
echo "3. Start the application:"
echo "     docker compose up -d --build"
echo ""
echo "4. Set up nginx + SSL (see docs/DEPLOYMENT.md § 5)"
echo ""
echo "5. Run health check:"
echo "     ./scripts/healthcheck.sh"
echo ""
