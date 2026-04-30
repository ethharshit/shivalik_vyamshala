# 🛠️ Troubleshooting Guide

Common issues and how to fix them.

---

## 🚨 Quick Diagnostic

```bash
# Run this first when anything is broken
./scripts/healthcheck.sh
```

This checks:
- Are all containers running?
- Is the database accessible?
- Is the API responding?
- Are migrations loaded?
- Is the web admin built?

---

# Login & Authentication Issues

## "OTP Login Failed" / "Invalid OTP" in production

**Cause #1:** Database migration `05_security.sql` not loaded.

```bash
# Check if refresh_tokens table exists
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "\d refresh_tokens"

# If "Did not find any relation named...": load migration
docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala < database/05_security.sql
```

**Cause #2:** OTP_DEV_MODE is true but you tried real OTP, or vice versa.

```bash
grep OTP_DEV_MODE .env
# In dev: OTP_DEV_MODE=true → use 123456
# In prod: OTP_DEV_MODE=false → real OTP via SMS/WhatsApp gateway
```

**Cause #3:** Rate limit hit (too many failed attempts).

```bash
# Wait 15 minutes, OR clear OTP attempts:
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "DELETE FROM otp_codes;"
```

## "Login successful but no tokens returned"

`refresh_tokens` table missing — see above (Cause #1).

## "Token expired" after working fine for an hour

Normal. Access tokens expire in 1 hour. The mobile app and web admin should auto-refresh using the refresh token (valid 7 days). If they don't:

```bash
# Check JWT_REFRESH_SECRET is set
grep JWT_REFRESH_SECRET .env

# Restart backend
docker compose restart backend
```

---

# Server / Deployment Issues

## "Backend container keeps restarting"

```bash
docker compose logs backend --tail 50
```

Common causes:

**Production safety check failed:**
```
❌ FATAL: Production security checks failed:
   • OTP_DEV_MODE must be false in production
   • JWT_SECRET must be at least 32 characters in production
```

→ Update `.env` with strong values, then `docker compose up -d`

**Database not ready:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

Wait 30 seconds — first startup takes time. Or:
```bash
docker compose down
docker compose up -d
docker compose logs -f backend
```

**Rate limit / OTP table issue:**
```
relation "refresh_tokens" does not exist
```

→ See "OTP Login Failed" above.

## "Cannot connect to backend from web admin"

```bash
# Check both are running
docker compose ps
# Both backend and web-admin should be "Up" / "healthy"

# Check CORS_ORIGIN matches what you're accessing from
grep CORS_ORIGIN .env
# If accessing as http://192.168.1.100:3000, CORS_ORIGIN should match exactly
```

## "Web admin shows blank white page"

```bash
# Check if it built successfully
docker compose logs web-admin

# If build failed, force rebuild:
docker compose build --no-cache web-admin
docker compose up -d web-admin
```

## "PostgreSQL container won't start"

```bash
# Check disk space
df -h

# Check Docker volume
docker volume ls | grep postgres

# Reset database (⚠️ DELETES ALL DATA)
docker compose down -v
docker compose up -d
```

---

# Performance Issues

## "App is slow / requests take 3+ seconds"

**Step 1:** Check container resources:
```bash
docker stats --no-stream
```

If CPU is high (>80%):
- Enable cluster mode in `.env`: `CLUSTER_WORKERS=4`
- Restart: `docker compose restart backend`

**Step 2:** Check database query performance:
```bash
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 5;
"
```

**Step 3:** Check connection pool:
```bash
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
SELECT state, count(*) FROM pg_stat_activity GROUP BY state;
"
# If "active" is at max (40), bump DB_POOL_MAX in .env
```

## "Rate limit blocking legitimate users"

```bash
# Check current limits
grep RATE_LIMIT .env

# Bump them
RATE_LIMIT_GENERAL=5000
RATE_LIMIT_AUTH=60

docker compose restart backend
```

This is common when reception desks share a single NAT IP.

---

# Database Issues

## "Database is full" / "out of disk"

```bash
# Check sizes
docker system df

# Vacuum (compact) database
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "VACUUM FULL;"

# Old audit logs grow large — clean them
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
DELETE FROM audit_log WHERE created_at < CURRENT_DATE - INTERVAL '90 days';
"
```

## "Lost data — need to restore from backup"

```bash
# Stop backend so nothing writes during restore
docker compose stop backend

# List backups
ls -lh backups/

# Restore (replace with actual backup file)
./scripts/restore.sh backups/backup-2026-04-29-080000.sql.gz

# Restart backend
docker compose start backend
```

## "Migration didn't run"

```bash
# Manually load all migrations
for f in database/01_schema.sql database/02_seed.sql database/03_extras.sql database/04_extras_v3.sql database/05_security.sql; do
  echo "Loading $f..."
  docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala -f "/docker-entrypoint-initdb.d/$(basename $f)" || \
    cat "$f" | docker compose exec -T postgres psql -U svg_user -d shivalik_vyamshala
done

# Verify all 31 tables exist
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "\dt"
```

---

# Mobile App Issues

## "Can't login from mobile app"

```bash
# Check API URL is correct
grep API_URL mobile/src/services/api.js
# Should be: https://api.yourdomain.com/api (production)
# OR: http://YOUR_LOCAL_IP:4000/api (local testing)

# NOTE: localhost won't work from a phone! Use the laptop's LAN IP.
```

To find your laptop's LAN IP:
- macOS/Linux: `ifconfig | grep inet` — look for `192.168.x.x` or `10.x.x.x`
- Windows: `ipconfig` — look for IPv4 Address

Update `mobile/src/services/api.js`:
```javascript
const API_URL = 'http://192.168.1.42:4000/api';  // your actual LAN IP
```

Rebuild app and reinstall on phone.

## "OTP not received on phone"

In dev mode (`OTP_DEV_MODE=true`):
- OTP is logged in backend console: `docker compose logs -f backend | grep OTP`
- Always use `123456` regardless

In production:
- Check WhatsApp gateway is configured correctly
- Check phone number format (should be 10 digits, no +91 prefix typically)
- Test with `curl`:

```bash
curl -X POST https://api.yourdomain.com/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","userType":"customer"}'
```

## "App crashes on startup"

```bash
# Check Metro/build logs
cd mobile
npm start

# Common fix: clear cache
npx react-native start --reset-cache
cd android && ./gradlew clean && cd ..
```

---

# Member / Data Issues

## "Member can't login on mobile app"

```bash
# Verify they exist and are active
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
SELECT customer_id, name, phone, membership_status FROM customers WHERE phone='9876543210';
"
```

If `membership_status` is `pending`, admin must approve them first.

## "Streak not updating after check-in"

Check the streaks table:

```bash
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
SELECT s.*, c.name FROM streaks s
JOIN customers c ON s.customer_id = c.customer_id
WHERE c.phone='9876543210';
"
```

If `current_streak` looks wrong, it could be:
- They missed a non-Sunday day (correctly reset)
- Time zone mismatch between server and gym location

To recalculate streaks for a member:

```sql
-- Run in psql
WITH att AS (
  SELECT customer_id, DATE(check_in) AS d
  FROM attendance
  WHERE customer_id = (SELECT customer_id FROM customers WHERE phone='9876543210')
  ORDER BY d
)
SELECT customer_id, COUNT(*) AS total_visits FROM att GROUP BY customer_id;
```

## "Wrong amount on receipt"

Receipts use price-snapshot — they show the price that was actually paid, NOT the current price. If you change a plan's price today, old receipts still show the old price.

If the wrong amount was entered, you need to:

1. Find the payment in admin → Payments
2. There's no "edit payment" by design (audit trail)
3. Issue a refund record (negative amount) and a corrected new payment

---

# General Maintenance

## "How do I update the system to latest code?"

```bash
cd /opt/shivalik-vyamshala

# Backup first!
./scripts/backup.sh

# Pull latest code
git pull   # or upload new zip

# Rebuild containers
docker compose down
docker compose up -d --build
```

## "How do I see who did what?"

The audit_log table tracks all important actions:

```bash
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "
SELECT al.created_at, s.name AS who, al.action, al.entity_type, al.entity_id
FROM audit_log al
LEFT JOIN staff s ON al.actor_id = s.staff_id
WHERE al.actor_type = 'staff'
ORDER BY al.created_at DESC
LIMIT 20;
"
```

## "Server full — need to free space"

```bash
# Clean up Docker
docker system prune -f

# Compact database
docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "VACUUM FULL;"

# Delete old backups (keep last 30 days)
find backups/ -name "*.sql.gz" -mtime +30 -delete

# Delete old logs
docker compose logs --tail=0 > /dev/null  # truncates log driver buffers
```

---

# When to Restart What

| Issue | Try this first |
|-------|----------------|
| Web admin slow / blank | `docker compose restart web-admin` |
| API errors | `docker compose restart backend` |
| Database connection issues | `docker compose restart postgres backend` |
| Everything broken | `docker compose restart` |
| Last resort | `docker compose down && docker compose up -d` |
| Config changed | Need restart of service that uses that config |

---

# Getting Help

## Diagnostic info to collect before asking for help

```bash
# Save this output and share with whoever is helping
{
  echo "=== System info ==="
  uname -a
  docker version
  docker compose version

  echo ""
  echo "=== Container status ==="
  docker compose ps

  echo ""
  echo "=== Recent backend logs ==="
  docker compose logs --tail 50 backend

  echo ""
  echo "=== Database tables ==="
  docker compose exec postgres psql -U svg_user -d shivalik_vyamshala -c "\dt"

  echo ""
  echo "=== Disk usage ==="
  df -h
  docker system df

  echo ""
  echo ".env (sensitive parts redacted):"
  sed 's/=.*/=<redacted>/' .env

} > /tmp/svg-diagnostic.txt 2>&1

cat /tmp/svg-diagnostic.txt
```

---

*Most issues are environmental (config, network, disk). Restart usually helps. Backups always help.*
