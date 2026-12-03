# CampusHub Foundation Audit

**Date:** 2026-12-03  
**Workspace:** `D:\Projects\CampusHub`  
**Auditor:** OpenCode (Big Pickle, opencode/big-pickle)  
**Scope:** Pre-development / pre-deployment foundation audit (no feature expansion, no AI/database implementation, no deployment actions)

## A. Executive Summary

The CampusHub repository is an early monorepo-style foundation with a Next.js 16 frontend and Rust/Axum backend. The core health-check flow exists, but the foundation had several deployment/readiness gaps.

**Verified baseline issues found:**
- **Critical (fixed):** Frontend production build failed under Next.js Cache Components because `page.tsx` performed runtime backend fetch outside a `<Suspense>` boundary.
- **High:** Repository is not ready for clean GitHub onboarding/deployment as-is: almost all project files are untracked (only `README.md` is committed), root `.env.local` exists locally, and there are no environment example files.
- **Medium (fixed):** Backend had no automated tests; `cargo test --locked` reported `0 passed; 0 failed` before fix.
- **Medium:** Frontend metadata and scaffold README remain generic; no frontend env example for `BACKEND_URL`.
- **Low:** `backend/target/` contains local build artifacts (ignored by git, but present on disk); no backend-specific `.gitignore` file (root ignore covers it).

**Verification after minimal fixes:** Backend fmt/check/clippy/test/release build passed; frontend eslint/tsc/build passed. npm audit reported 0 vulnerabilities. Cargo audit tool not installed.

**Deployment readiness:** **Ready with limitations** for initial test deployment after repository hygiene/env/config decisions are made. Not ready for production-grade deployment (no auth, no DB, limited observability, uncommitted project state).

## B. Current Architecture and Project Structure

### Repository / Git
- Git repo at root: **yes** (`.git/` present)
- Remote: `origin https://github.com/MITshreyas/CampusHub.git`
- Branch: `main` tracking `origin/main`
- Latest commit: `b53642c first commit`
- **Tracked files:** only `README.md` (`git ls-files`)
- **Untracked:** `.gitignore`, `backend/`, `frontend/`, `docs/` (created during audit), root `.env.local` exists locally (untracked, ignored)

### Structure (relevant, excluding generated dirs in inspection)
```
CampusHub/
  .env.local                 # local, untracked, ignored; contains BACKEND_URL (redacted)
  .gitignore
  README.md                  # tracked
  backend/
    Cargo.toml
    Cargo.lock               # untracked
    src/main.rs
    target/                  # local build artifacts, ignored
  frontend/
    .gitignore
    AGENTS.md
    README.md
    eslint.config.mjs
    next.config.ts
    package.json
    package-lock.json         # untracked
    tsconfig.json
    public/*
    src/app/
      favicon.ico
      globals.css
      layout.tsx
      page.tsx
  docs/audits/foundation-audit.md  # this report
```

### Frontend
- Next.js `16.5.0`, React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`
- App Router, single route `/` + default not-found static route
- `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, turbopack css rule for tailwind
- Health check uses server-side `fetch` to `${BACKEND_URL}/api/health`, `cache: "no-store"`, 5s timeout, graceful null on failure

### Backend
- Rust `1.100.1`, Cargo `1.100.1`; Axum `0.8`, Tokio `1.54.1` (macros, rt-multi-thread, net), Serde/Serde JSON
- Endpoints: `GET /` -> `"Welcome to CampusHub API!"`; `GET /api/health` -> expected JSON
- Host/port configurable via `HOST`/`PORT`, defaults `127.0.0.1:8080`

## C. Issues Discovered

| Severity | File | Root cause | Evidence | Recommended solution | Fixed |
|---|---|---|---|---|---|
| Critical | `frontend/src/app/page.tsx` | Runtime backend fetch (`cache: "no-store"`) executed during prerender path without Suspense boundary while Cache Components are enabled. | `npm run build` failed: `Route "/": Next.js encountered uncached or runtime data during prerendering... fetch(...) ... accessed outside of <Suspense> ... Export encountered an error on /page: /, exiting the build.` Exit 1. | Move dynamic backend status into async component wrapped in `<Suspense>` with static fallback; keep `cache: "no-store"` and timeout; handle missing `BACKEND_URL`. | **Yes** |
| High | Git repo / project files | Foundation files not committed; only `README.md` tracked. This blocks reproducible GitHub/Vercel/Render deployment from repo state. | `git ls-files` => `README.md` only. `git status --short` showed `?? .gitignore`, `?? backend/`, `?? frontend/`. | Review and commit intended foundation files (including `.gitignore`, lockfiles, source). Exclude secrets/artifacts. Do after user approval. | No (requires approval) |
| High | `.env.local` (root), env config | Local env file exists; no `.env.example` files to document required config for frontend/backend. Risk of onboarding/deployment misconfiguration. | Root `.env.local` exists, ignored by `.gitignore:11:.env.*`; contains `BACKEND_URL=<redacted>`. No `frontend/.env.example`, `.env.example`, or `backend/.env.example`. | Add committed `.env.example` files with placeholders; document `BACKEND_URL`, `HOST`, `PORT`. Keep real `.env*` ignored. | No |
| Medium | `backend/src/main.rs`, `backend/Cargo.toml` | No automated tests existed for API contract. | Before fix: `cargo test --locked` => `running 0 tests ... 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out`. Exit 0. | Add minimal router tests for `/` and `/api/health` using axum/tower test utilities (TDD-aligned minimal coverage). | **Yes** |
| Medium | `frontend/src/app/layout.tsx` | Default create-next-app metadata; not aligned with CampusHub identity. | `metadata.title = "Create Next App"`, description generic. | Update metadata to CampusHub-appropriate title/description before deployment. | No (minor content; can be fixed on approval) |
| Medium | `frontend/README.md`, `README.md` | Generic/placeholder docs; insufficient deployment/dev instructions for monorepo. | `README.md` contains only `# CampusHub`; frontend README is stock Next.js template. | Add concise root README with architecture, local run, env vars, build/test commands, deployment notes. | No |
| Low | `backend/target/` on disk | Local build artifacts present; can consume space/confuse audits. Ignored by git. | `git check-ignore -v backend/target` matched `.gitignore:2:**/target/`; directory exists with debug/release outputs. | Keep ignored; optionally clean with `cargo clean` when needed. Do not commit. | No action needed |
| Low | `frontend/.gitignore` includes `next-env.d.ts` | `next-env.d.ts` is ignored/untracked; Next.js regenerates it, but common practice varies. Current config causes `git check-ignore` match. | `frontend/.gitignore:41:next-env.d.ts` ignores file; file exists untracked. | Confirm desired policy; usually safe to keep ignored for this setup, but ensure TS/build works in CI (it does). | No |
| Low | Deployment/security hardening | No CORS/auth/rate limiting/observability; backend binds default localhost (good for dev) but deployment needs env config. | Code inspection: no CORS layer, no auth. Expected for current stage. | Document as expected limitation; add hardening before public production. | No (by design/deferred) |

## D. Files Modified

| File | Change | Why |
|---|---|---|
| `frontend/src/app/page.tsx` | Refactored backend health check into `BackendStatus` async server component wrapped in `<Suspense fallback={<BackendStatusFallback/>}>`; added `BACKEND_URL` guard; kept `cache: "no-store"` and `AbortSignal.timeout(5000)`; typed JSON response. | Fix critical Next.js Cache Components prerender/build failure while preserving live backend status, graceful disconnect behavior, and static page shell. |
| `backend/src/main.rs` | Extracted `app()` router builder; added two async integration-style tests for `/` and `/api/health`; kept endpoint behavior and env-configured host/port startup. | Add minimal meaningful automated tests (previously zero tests) and make router testable without changing runtime behavior. |
| `backend/Cargo.toml` | Added dev-dependencies: `http-body-util = "0.1"`, `tower = { version = "0.5", features = ["util"] }`. | Required for Axum router tests with `oneshot` and body collection. |
| `backend/Cargo.lock` | Updated by Cargo during test/build after dev-dependency addition. | Lockfile must reflect dependency graph; keep builds reproducible. |
| `docs/audits/foundation-audit.md` | Created audit report. | Requested deliverable. |

**No dependency version upgrades were made. No unrelated features added. No files deleted.**

## E. Verification Results

### Environment
- `node -v`: `v26.8.1`
- `npm -v`: `11.19.0`
- `rustc -V`: `rustc 1.100.1 (20ddd0171 2026-11-25)`
- `cargo -V`: `cargo 1.100.1 (3acc79c0c 2026-11-05)`
- OS: Windows (win32), PowerShell

### Commands executed (sequential where intensive)

| Command | Working dir | Exit code | Result |
|---|---:|---:|---|
| `git status` | root | 0 | Branch up to date; untracked `.gitignore`, `backend/`, `frontend/` |
| `git remote -v` | root | 0 | origin fetch/push configured |
| `git branch -v` | root | 0 | `main b53642c first commit` |
| `git ls-files --others --exclude-standard` | root | 0 | Listed untracked project files |
| `git diff --stat` / `--cached --stat` | root | 0 | No tracked diffs |
| `git check-ignore -v ...` | root | 0 | Confirmed ignores for env/artifacts/target/node_modules/.next/next-env.d.ts |
| `cargo fmt --check` | backend | 0 | Passed after formatting fix (`cargo fmt` applied once) |
| `cargo check --locked` | backend | 0 | Passed |
| `cargo clippy --locked --all-targets -- -D warnings` | backend | 0 | Passed |
| `cargo test --locked` | backend | 0 (but 0 tests before fix) | Baseline: `0 passed; 0 failed; 0 ignored; 0 measured`. **Not sufficient as verification.** |
| `cargo test` (after adding tests) | backend | 0 | `2 passed; 0 failed; 0 ignored` |
| `cargo fmt --check` (post-test) | backend | 0 | Passed |
| `cargo clippy --locked --all-targets -- -D warnings` (post-fix) | backend | 0 | Passed |
| `cargo build --release --locked` | backend | 0 | Passed |
| `npx eslint .` | frontend | 0 | Passed |
| `npx tsc --noEmit` | frontend | 0 | Passed |
| `npm run build` (baseline) | frontend | **1** | Failed: uncached/runtime data during prerender on `/` outside Suspense |
| `npm run build` (after fix) | frontend | 0 | Passed; `/` prerendered static, `/_not-found` static |
| `npx eslint .` (post-fix) | frontend | 0 | Passed |
| `npm audit --json` | frontend | 0 | 0 vulnerabilities |
| `cargo audit --version` | backend | 101 | `cargo-audit` not installed; no Rust advisory audit run |
| `Invoke-WebRequest http://127.0.0.1:8080/api/health` | root | 0 | Returned expected JSON from already-running local backend process |
| `Invoke-WebRequest http://127.0.0.1:8080/` | root | 0 | Returned `Welcome to CampusHub API!` |

### Checks not performed / limitations
- **No browser-rendered E2E test** with browser automation tool (not used). Manual browser check recommended.
- **Frontend dev server not started** by audit to avoid duplicate servers; port 3000 not in use. Port 8080 already in use by existing `backend.exe` process (PID 16380) — not terminated.
- **`cargo audit` not run** (tool unavailable).
- **No Vercel/Render deployment performed** (prohibited without approval).
- **No Docker/WSL/Ollama/DB installation** (prohibited).

## F. Security Findings

- **No secrets exposed in report.** `.env.local` values were redacted during inspection.
- **Root `.env.local` present locally** and contains `BACKEND_URL`; it is ignored by git (`.gitignore:11:.env.*`) and not tracked. **Risk:** accidental sharing outside git, or confusion due to root location vs frontend env. Prefer `frontend/.env.local` or clear env example docs.
- **No tracked env files detected** by `git ls-files` pattern check for env/secret/key/token/password.
- **Frontend env usage:** only server-side `process.env.BACKEND_URL` in `page.tsx`; no `NEXT_PUBLIC_*` secrets added. Good.
- **Backend:** binds `127.0.0.1:8080` by default; configurable via `HOST/PORT` for deployment - acceptable. No auth/CORS/rate limiting yet; expected for dev stage.
- **Dependency audit:** `npm audit` reported 0 vulnerabilities (info/low/mod/high/critical all 0). `cargo audit` unavailable.
- **Supply chain / reproducibility:** `backend/Cargo.lock` and `frontend/package-lock.json` exist but are **not tracked** in git - high reproducibility/deployment risk.
- **Do not run `npm audit fix --force`**. No automatic dependency changes made.

## G. Git Repository Status

- **Repo:** single git repo at root; no nested `.git` directories found in `backend/` or `frontend/`.
- **Remote:** `origin https://github.com/MITshreyas/CampusHub.git` (fetch/push).
- **Branch:** `main`, up to date with `origin/main` at audit start.
- **Status at audit end:** untracked files present - `.gitignore`, `backend/`, `frontend/`, `docs/`; no staged changes; no tracked modifications.
- **Ignored correctly:** `backend/target/`, `frontend/node_modules/`, `frontend/.next/`, `.env.local`, `frontend/.env.local`, `frontend/next-env.d.ts`, `*.log` pattern present, `*.gguf` present.
- **Not ready for commit as-is without review:** many foundational files untracked; user asked not to commit/push without approval. Recommend deliberate initial foundation commit after review.
- **Preserved existing user changes:** no user files deleted; modifications limited to audit/fix targets listed above.

## H. Deployment Readiness

**Status: Ready with limitations** (for initial test deployment only, after repo/env hygiene).

### Ready
- Backend endpoints respond with expected JSON/text.
- Backend configurable `HOST`/`PORT`; default local bind; can bind `0.0.0.0` for cloud.
- Backend release build passes (`cargo build --release --locked`).
- Frontend production build passes with Cache Components enabled.
- Frontend handles unavailable backend gracefully and does not require backend during build.
- No paid services required.

### Limitations / blockers before public deployment
- Project files mostly untracked - GitHub/Vercel/Render deployments from repo will not include current app.
- Missing env example/documentation (`BACKEND_URL`, `HOST`, `PORT`).
- No authentication/authorization, no persistent DB, no rate limiting/CORS policy review.
- Generic metadata/README.
- Node 26.x is current/local; Vercel/Render support for non-LTS/current versions should be verified before deployment. Prefer active LTS for production stability unless platform explicitly supports 26.x.
- Rust toolchain version on Render must support lockfile/Cargo v4 edition 2024 config as used by project; verify Render's Rust version or pin via `rust-toolchain.toml`.

## I. Recommended Render and Vercel Configuration

> **Verify against official docs before creating services.** Do not create cloud resources without approval.

### Render (Rust backend test)
- **Service type:** Web Service
- **Root directory:** `backend`
- **Environment:** Rust (native) if supported; alternatively Docker is common, but Docker is disallowed by constraints - confirm native Rust support.
- **Build command:** `cargo build --release --locked`
- **Start command:** `./target/release/backend` (Linux) / appropriate binary path per Render environment
- **Health check path:** `/api/health`
- **Environment variables:**
  - `HOST=0.0.0.0`
  - `PORT` - provided by Render; app already reads it
- **Instance:** Free tier for testing; expect cold starts/spin-down behavior
- **Caveats:** verify Rust/Cargo version supports `edition = "2024"` and lockfile format; pin toolchain with `rust-toolchain.toml` if needed. Free tier has sleep/cold-start and resource limits.

### Vercel (Next.js frontend test)
- **Project root directory:** `frontend`
- **Framework preset:** Next.js
- **Build command:** `npm run build` (default)
- **Install command:** `npm install` (or default; lockfile should be committed)
- **Output:** Next.js default
- **Environment variables:**
  - `BACKEND_URL=https://<your-render-service>.onrender.com` (server-side only, no `NEXT_PUBLIC_`)
- **Node version:** verify supported Node version in Vercel project settings; prefer Active LTS for production. Local is Node 26.8.1 - confirm compatibility.
- **Caveats:** backend on Render free tier may cold-start, causing initial health fetch timeout/disconnected state; frontend already handles gracefully. No CORS needed for current server-side fetch pattern.

## J. Remaining Blockers

1. **Repo not deployment-ready as committed state:** project files untracked. Need deliberate git add/commit (approval required).
2. **Env documentation missing:** add `.env.example` files / deployment env docs for `BACKEND_URL`, `HOST`, `PORT`.
3. **Toolchain/deployment compatibility confirmation:** verify Vercel Node support policy for chosen version; verify Render native Rust supports Rust 1.100+/edition 2024 or add `rust-toolchain.toml`.
4. **No cargo-audit in environment:** Rust dependency advisory audit not performed.
5. **Manual browser verification still needed:** confirm rendered connected/disconnected UI states in real browser.

## K. Recommended Next Development Steps

1. **Repo hygiene (approval-gated):** add `.env.example` files, update READMEs, review `.gitignore`, then commit foundation files including lockfiles.
2. **Deployment smoke test:** deploy backend to Render, frontend to Vercel with `BACKEND_URL`; validate `/api/health` and UI states including cold start.
3. **Pin toolchains:** add `rust-toolchain.toml` and frontend `engines`/`.nvmrc` or Vercel Node setting aligned with supported LTS.
4. **Add CI:** GitHub Actions running cargo fmt/check/clippy/test and frontend lint/tsc/build.
5. **Improve backend operability:** structured logging/tracing, graceful shutdown, explicit error responses, basic CORS policy only if browser-direct calls are introduced later.
6. **Then proceed to foundation features:** auth design, PostgreSQL/SQLx schema, after explicit approval - still no AI/paid services per constraints.

## L. Proposed Git Commit Message

```
chore: audit and harden CampusHub foundation

- fix Next.js Cache Components prerender by isolating backend health fetch in Suspense
- add minimal Axum route tests for home and health endpoints
- add backend dev dependencies for router testing and update Cargo.lock
- document foundation audit findings and deployment readiness
```

> Do not commit/push without explicit approval. This message assumes you also stage the currently untracked foundation files intentionally; otherwise split into smaller commits.

## Appendix: Key Evidence Snippets

- **Frontend build failure (baseline):** `Route "/": Next.js encountered uncached or runtime data during prerendering... fetch(...) ... accessed outside of <Suspense>`; exit 1.
- **Frontend build success (after fix):** `/` and `/_not-found` prerendered as static content; exit 0.
- **Backend tests (after fix):** `running 2 tests ... test tests::home_returns_welcome_message ... ok ... test tests::health_returns_expected_json ... ok ... 2 passed; 0 failed`.
- **Health endpoint live check:** `{"ai":"deferred","backend":"Rust + Axum","database":"pending","service":"CampusHub API","status":"online","version":"0.1.0"}`.
- **npm audit:** 0 vulnerabilities across 435 total dependencies.
- **cargo audit:** not installed; command unavailable.

## Skills/Methodology Note

- The user-requested Superpowers methodology was **applied as principles** (systematic debugging, root cause analysis, minimal fix, TDD for missing backend tests, verification before completion). I did **not** install or execute external skill packages; no skill tool was loaded in this session.
- I followed Next.js 16 local docs (`node_modules/next/dist/docs`) for Cache Components/Suspense/connection guidance and used evidence from build output. No frontend redesign was performed.
