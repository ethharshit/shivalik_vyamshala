# 🤝 Contributing Guide

Thank you for considering a contribution to Shivalik Vyamshala!

This document explains how to set up the development environment, our coding conventions, and how to submit changes.

---

## 📋 Code of Conduct

Be respectful, constructive, and patient. This is an open project for a real gym in Ambala. Comments and PRs should be in English (so others can collaborate). Focus on facts, not personal opinions.

---

## 🛠️ Getting Started

### 1. Fork & Clone

```bash
# Fork on GitHub, then:
git clone https://github.com/YOUR_USERNAME/shivalik-vyamshala.git
cd shivalik-vyamshala

# Add upstream remote to keep your fork updated
git remote add upstream https://github.com/ORIGINAL_OWNER/shivalik-vyamshala.git
```

### 2. Set Up Local Environment

See [`docs/INSTALL.md`](./docs/INSTALL.md) for full OS-specific instructions. The fastest path:

```bash
cp .env.example .env
docker compose up -d --build
```

### 3. Create a Branch

```bash
# Always branch from main
git checkout main
git pull upstream main
git checkout -b feat/short-description
# OR
git checkout -b fix/short-description
```

**Branch naming:**
- `feat/` — new features (e.g., `feat/whatsapp-integration`)
- `fix/` — bug fixes (e.g., `fix/streak-not-updating`)
- `docs/` — documentation only (e.g., `docs/install-guide`)
- `refactor/` — code cleanup
- `perf/` — performance improvements
- `chore/` — maintenance, deps updates

---

## 📝 Coding Standards

### Backend (Node.js)

- **Module style:** CommonJS (`require`/`module.exports`) — matches existing code
- **Async:** Use `async/await`, not callbacks or `.then()` chains
- **Errors:** Pass to Express via `next(err)` — let the global error handler format
- **SQL:** Always use parameterized queries (`$1, $2, ...`). Never concatenate values into SQL strings
- **Branch isolation:** Every query that touches branch-scoped data must filter by `req.user.branch_id` for non-admin users
- **Audit:** For important actions (create/update/delete), call `logAction(...)` from `services/audit.js`

```javascript
// ✅ Good
const result = await query(
  'SELECT * FROM customers WHERE branch_id = $1 AND status = $2',
  [req.user.branch_id, 'active']
);

// ❌ Bad — SQL injection risk + no branch isolation
const result = await query(
  `SELECT * FROM customers WHERE status = '${status}'`
);
```

### Web Admin (React)

- **Components:** Functional components with hooks, never class components
- **State:** `useState` for local, `Context` for cross-cutting concerns. Keep it simple — no Redux unless needed
- **Styling:** Use the existing CSS variables (`var(--brand-green)`, etc.) and class names from `styles.css`. Don't introduce a CSS framework
- **API calls:** Always go through `services/api.js`. Never call `fetch()` directly from components
- **Loading states:** Every page that fetches must show a loading state — `setLoading(true)` before, `setLoading(false)` in finally

### Mobile (React Native)

- **Navigation:** Add new screens to `RootNavigator.js`
- **Theme:** Use the `colors` constants from `utils/colors.js`. Stay on dark theme
- **API calls:** Through `services/api.js`. Refresh token logic is already wired
- **Lists:** Use `FlatList` for anything 10+ items, never `ScrollView` with `.map()`

---

## ✅ Pre-PR Checklist

Before opening a pull request:

- [ ] Code runs locally (`docker compose up -d` succeeds)
- [ ] Backend syntax check passes (`node -c src/server.js` and all controllers)
- [ ] Web admin builds (`cd web-admin && npm run build` succeeds)
- [ ] No console errors in browser when using your changes
- [ ] No `.env` or other secrets committed (check `git status` carefully)
- [ ] No `node_modules/` accidentally committed
- [ ] Updated documentation if user-facing change (README, USER_GUIDE, etc.)
- [ ] Updated `CHANGELOG.md` with a brief note in the "Unreleased" section
- [ ] PR description explains *why*, not just *what*

---

## 🐛 Reporting Bugs

Use the [bug report template](.github/ISSUE_TEMPLATE/bug_report.md) when filing an issue.

A good bug report includes:
1. **What you did** (exact steps)
2. **What you expected** to happen
3. **What actually happened**
4. **Browser / OS / Node version**
5. **Console / server logs** (with secrets redacted)
6. **Screenshots** if UI-related

---

## 💡 Proposing Features

Use the [feature request template](.github/ISSUE_TEMPLATE/feature_request.md).

Before opening: search existing issues to see if it's been discussed. Big features should start as a discussion before code is written.

---

## 🔐 Reporting Security Issues

**Do NOT open a public GitHub issue for security vulnerabilities.**

See [SECURITY.md](./SECURITY.md) for the responsible disclosure process.

---

## 🎯 What We're Looking For

### High value contributions
- Bug fixes (especially production issues)
- Performance improvements with benchmarks
- WhatsApp / SMS gateway integrations
- Mobile UI polish
- Documentation improvements
- Test coverage

### Lower priority
- Pure refactoring without a clear benefit
- Adding new dependencies (we prefer minimalism)
- Changes to the tech stack

---

## 📦 Pull Request Process

1. Update your branch with latest `main`:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. Ensure your commits are clean. Squash trivial commits:
   ```bash
   git rebase -i HEAD~5
   ```

3. Push and open PR:
   ```bash
   git push origin feat/your-branch
   ```

4. PR description should answer:
   - What problem does this solve?
   - How did you solve it?
   - How can the reviewer test it?
   - Any breaking changes?

5. Wait for review. Be patient and responsive to feedback.

6. Once approved, the maintainer will merge.

---

## 🗣️ Commit Message Format

We use a relaxed Conventional Commits style:

```
type(scope): short description

Optional longer body explaining why this change was needed.
Wrap at 72 chars.

Refs #123
```

**Types:** `feat`, `fix`, `docs`, `refactor`, `perf`, `chore`, `style`

**Examples:**
```
feat(payments): add cheque payment mode
fix(streak): respect Sunday auto-skip across timezones
docs(install): add Fedora 40 instructions
perf(dashboard): parallelize 7 queries with Promise.all
```

---

## 🏗️ Project Structure

```
shivalik-vyamshala/
├── backend/                   # Node.js + Express API
│   ├── src/
│   │   ├── controllers/       # Request handlers (one file per resource)
│   │   ├── routes/            # Route definitions
│   │   ├── middleware/        # Auth, error handling
│   │   ├── config/            # DB pool, etc.
│   │   ├── services/          # Reusable business logic
│   │   ├── utils/             # Helpers
│   │   ├── server.js          # Express app entry
│   │   └── cluster.js         # Production cluster mode
│   └── package.json
├── web-admin/                 # React + Vite
│   ├── src/
│   │   ├── pages/             # One component per route
│   │   ├── components/        # Reusable UI components
│   │   ├── services/api.js    # All API calls go here
│   │   ├── context/           # React Context (auth, etc.)
│   │   └── styles.css         # Global CSS
│   └── package.json
├── mobile/                    # React Native (Android + iOS)
│   └── src/
│       ├── screens/           # One per app screen
│       ├── components/        # Reusable mobile components
│       ├── navigation/        # React Navigation setup
│       └── services/api.js
├── database/                  # SQL migrations (run in order)
│   ├── 01_schema.sql
│   ├── 02_seed.sql
│   ├── 03_extras.sql
│   ├── 04_extras_v3.sql
│   └── 05_security.sql
├── docs/                      # Documentation
├── scripts/                   # Operational scripts
└── docker-compose.yml         # One-command deploy
```

---

## ❓ Questions?

- Open a [Discussion](../../discussions) for general questions
- Open an [Issue](../../issues) for bugs or feature requests
- Check existing docs in [`docs/`](./docs/) first

Happy contributing! 💪
