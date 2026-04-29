# 🚀 Quick Start Guide

The fastest path to running Shivalik Vyamshala on your computer.

## Prerequisites
1. Install **Docker Desktop**: https://docker.com/products/docker-desktop

That's it. Docker brings PostgreSQL, Node.js, and everything else.

## 3-Step Local Run

```bash
# Step 1
cp .env.example .env

# Step 2 (first time only - takes ~3-5 minutes)
docker compose up -d --build

# Step 3 — open in your browser:
# http://localhost:3000
```

## Login
- **Phone**: 9999999999
- **OTP**: 123456 (shown in dev mode)

## What's Running

| URL | What |
|-----|------|
| http://localhost:3000 | Web Admin Panel |
| http://localhost:4000 | Backend API |
| http://localhost:4000/health | Health check |
| localhost:5432 | PostgreSQL (svg_user / changeme_strong_password) |

## Stop
```bash
docker compose down
```

## Stop & Wipe Data (clean restart)
```bash
docker compose down -v
```
