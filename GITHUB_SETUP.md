# 🐙 Putting This Project on GitHub

Step-by-step guide to publish the project to GitHub.

This guide is written for someone who has never used GitHub before. If you're already comfortable with Git, jump to **§ Quick Setup** at the end.

---

## 🤔 Why GitHub?

- **Backup** — code is safe even if your laptop dies
- **History** — see who changed what, when, and why
- **Collaboration** — multiple developers can work together
- **Deploy** — pull latest code on your production server with `git pull`
- **Free** — public repos are free, private repos free for up to 5 collaborators

---

## 📋 Prerequisites

You need:
1. A GitHub account → Sign up at https://github.com (free)
2. Git installed on your computer → https://git-scm.com/downloads
3. The project folder on your computer

### Verify Git is installed

Open Terminal (Mac/Linux) or Git Bash (Windows):

```bash
git --version
# Should show: git version 2.x.x
```

---

## 🎯 Decision: Public or Private?

| Type | Visibility | Cost | Best for |
|------|-----------|------|----------|
| **Public** | Anyone can see | Free | Open source, sharing, learning |
| **Private** | Only invited people | Free for personal use | Business code, customer data |

**For Shivalik Vyamshala recommendation:** **Private** — it contains business logic specific to your gym. You can always make it public later.

---

# 🚀 Step-by-Step: First Time Setup

## Step 1: Configure Git on your computer (one-time)

Open terminal and run:

```bash
git config --global user.name "Your Name"
git config --global user.email "your-github-email@example.com"

# Recommended: use 'main' as default branch
git config --global init.defaultBranch main
```

## Step 2: Create the GitHub repository

1. Go to https://github.com/new
2. Fill in:
   - **Repository name:** `shivalik-vyamshala`
   - **Description:** `Multi-branch gym management system — Web admin + Mobile app + REST API`
   - **Visibility:** Choose **Private** (recommended)
   - **Initialize with:** ❌ Do NOT check any boxes — we already have files locally
3. Click **Create repository**
4. You'll see a page with setup instructions — **keep this tab open**, you'll copy URLs from it

## Step 3: Initialize your local project as a Git repo

In your terminal, navigate to the project folder:

```bash
# Mac/Linux
cd ~/projects/shivalik-vyamshala

# Windows (Git Bash)
cd /c/projects/shivalik-vyamshala
```

Initialize git:

```bash
# Initialize the repo
git init

# Verify .gitignore is in place (already created — just confirm)
cat .gitignore | head -5

# Stage all files (excludes .gitignore'd ones automatically)
git add .

# Check what will be committed (should NOT see node_modules, .env, etc.)
git status
```

⚠️ **IMPORTANT — Verify before committing:**

```bash
# These should NOT show up in git status:
git status | grep -E "(\.env|node_modules|/dist/)"
# If you see anything, your .gitignore isn't working — FIX BEFORE COMMITTING
```

If `.env` shows up, **STOP** — you'd commit your secrets to GitHub. Run:
```bash
echo ".env" >> .gitignore
git add .gitignore
git status  # verify .env is gone now
```

## Step 4: Make your first commit

```bash
git commit -m "Initial commit: Shivalik Vyamshala v1.0"
```

You'll see something like:
```
[main (root-commit) abc1234] Initial commit: Shivalik Vyamshala v1.0
 87 files changed, 12000 insertions(+)
```

## Step 5: Connect to GitHub and push

Copy the URL from your GitHub repo page (the HTTPS one, ends in `.git`):

```bash
# Add the remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/shivalik-vyamshala.git

# Verify
git remote -v

# Rename branch to main (if not already)
git branch -M main

# Push everything
git push -u origin main
```

GitHub will ask for credentials:
- **Username:** Your GitHub username
- **Password:** ⚠️ NOT your GitHub password! Use a **Personal Access Token** (see below)

### Creating a Personal Access Token (PAT)

GitHub disabled password auth for git in 2021. You need a token instead:

1. Go to https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. **Note:** "Shivalik Vyamshala laptop"
4. **Expiration:** 90 days (or "No expiration" if you accept the risk)
5. **Scopes:** check `repo` (everything under it)
6. Click "Generate token"
7. **Copy the token immediately** — you can't see it again!
8. Paste it as your password when git asks

### Better: Use SSH (one-time pain, lifetime gain)

```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your-github-email@example.com"
# Press Enter for default location, optionally add a passphrase

# Show your public key
cat ~/.ssh/id_ed25519.pub
# Copy the entire output
```

Add to GitHub:
1. Go to https://github.com/settings/keys
2. Click "New SSH key"
3. Title: "My Laptop"
4. Paste the public key
5. Save

Then change your remote URL:
```bash
git remote set-url origin git@github.com:YOUR_USERNAME/shivalik-vyamshala.git
git push -u origin main
```

No more passwords needed. Forever.

---

# 🎉 Congratulations!

Your project is on GitHub. Visit `https://github.com/YOUR_USERNAME/shivalik-vyamshala` to see it.

---

# 🔧 Recommended Repository Settings

After your first push, configure these on GitHub for a professional setup:

## 1. Repository description and topics

Click the ⚙️ gear next to "About" on the repo home page:

- **Description:** "Multi-branch gym management system for Shivalik Vyamshala — REST API, web admin, mobile app, and PostgreSQL backend."
- **Website:** (optional) link to live deployment
- **Topics:** Add `gym-management`, `nodejs`, `react`, `react-native`, `postgresql`, `docker`, `india`

## 2. Branch protection (highly recommended)

Settings → Branches → Add rule for `main`:

- ✅ Require pull request before merging
- ✅ Require approvals (1 reviewer)
- ✅ Require status checks to pass (select the CI workflows)
- ✅ Do not allow force pushes

This prevents accidental damage to production code.

## 3. Enable Dependabot

Settings → Code security and analysis:

- ✅ Dependabot alerts
- ✅ Dependabot security updates
- ✅ Dependabot version updates

The `.github/dependabot.yml` we provided will automatically watch backend, web-admin, and mobile dependencies.

## 4. Enable GitHub Actions (CI)

The `.github/workflows/` files we provided run automatically on push:
- **backend-ci.yml** — syntax check + smoke test against real PostgreSQL
- **web-admin-ci.yml** — build verification
- **docker.yml** — verify Docker images build

Settings → Actions → General → "Allow all actions" (or restrict if preferred)

You'll see green ✅ or red ❌ checks on every commit.

## 5. Add collaborators

Settings → Collaborators → Add people

Invite your developer with appropriate role:
- **Read** — can view, can't change
- **Triage** — can label issues, no code changes
- **Write** — can push to non-protected branches
- **Maintain** — write + manage settings (no critical ones)
- **Admin** — full control

## 6. Set up secrets for deployment (later)

When you have a deployment pipeline:

Settings → Secrets and variables → Actions → New repository secret

Add things like:
- `DEPLOY_HOST` — your production server IP
- `DEPLOY_KEY` — private SSH key for deployment
- `WHATSAPP_API_KEY`

These are encrypted and never appear in logs.

---

# 📤 Daily Workflow

Once set up, here's how you typically use Git:

## Pulling latest changes

```bash
git pull
```

## Making changes

```bash
# Always create a new branch for changes
git checkout -b fix/whatever-i-am-fixing

# Make your code changes...

# Stage them
git add .

# Or stage specific files
git add backend/src/controllers/auth.controller.js

# Check what's staged
git status

# Commit with a clear message
git commit -m "fix(auth): handle empty OTP code gracefully"

# Push the branch
git push -u origin fix/whatever-i-am-fixing
```

Then on GitHub, open a Pull Request to merge into `main`.

## Updating production from GitHub

On your production server:

```bash
cd /opt/shivalik-vyamshala
git pull origin main
docker compose up -d --build
```

---

# ⚠️ Common Mistakes to Avoid

### 1. Committing `.env` with real secrets

❌ This is the #1 way credentials leak.

✅ The `.gitignore` we provided already excludes `.env`. Verify before every commit:
```bash
git status | grep -i env
# Should ONLY show .env.example, never .env
```

If you accidentally committed `.env` once:
```bash
# Remove from git but keep on disk
git rm --cached .env
git commit -m "fix: remove .env from tracking"
git push

# IMPORTANT: Also rotate ALL secrets that were in that .env file
# (assume they're now public knowledge)
```

### 2. Committing `node_modules/`

If you see `node_modules/` in `git status`, your `.gitignore` isn't working. The folder is huge and unnecessary.

```bash
git rm -r --cached node_modules
git commit -m "fix: remove node_modules from tracking"
```

### 3. Force-pushing to `main`

`git push --force` can erase your team's work. Never do it on shared branches.

If you really need to fix a commit, use:
```bash
git push --force-with-lease    # safer alternative
```

### 4. Not pulling before pushing

If others are working on the project:
```bash
git pull --rebase    # always pull before push
git push
```

### 5. Working directly on `main`

❌ `git checkout main && (make changes) && git push`
✅ `git checkout -b feat/my-change && (make changes) && git push -u origin feat/my-change`

Then merge via Pull Request. This gives you CI checks and review.

---

# 🚀 Quick Setup (for the impatient)

```bash
# 1. Create repo on GitHub (private), then:

cd shivalik-vyamshala
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin git@github.com:YOUR_USERNAME/shivalik-vyamshala.git
git push -u origin main

# 2. On GitHub:
# - Settings → Branches → Protect main
# - Settings → Code security → Enable Dependabot
# - About → Add description and topics
```

---

# 📚 Going Further

- **GitHub Actions** — see the `.github/workflows/` files we set up
- **GitHub Issues** — track bugs/features (templates in `.github/ISSUE_TEMPLATE/`)
- **GitHub Discussions** — community Q&A (enable in Settings → Features)
- **GitHub Pages** — host docs at `https://username.github.io/shivalik-vyamshala/`
- **Renovate** — alternative to Dependabot with more features
- **GitHub Codespaces** — develop in a cloud editor (paid feature)

---

# 🆘 Stuck?

| Issue | Solution |
|-------|----------|
| "Permission denied (publickey)" | SSH key not set up — see § Better: Use SSH |
| "Repository not found" | Wrong remote URL — check with `git remote -v` |
| "Updates were rejected" | Need to `git pull` first, then push |
| Accidentally committed secrets | Rotate the secrets immediately, see Common Mistakes #1 |
| `.gitignore` not working | Check syntax — no spaces, one pattern per line |
| Big files won't push (>100MB) | Use [Git LFS](https://git-lfs.com) for large files |

GitHub's official docs are excellent: https://docs.github.com

---

*GitHub is your code's home. Treat it well, and it'll keep your project safe.* 🏠
