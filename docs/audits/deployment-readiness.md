# CampusHub Deployment Readiness Report

**Date:** 2026-12-03  
**Workspace:** `D:\Projects\CampusHub`  
**Sprint:** Deployment Preparation and CI/CD Foundation  
**Auditor:** OpenCode (Big Pickle, opencode/big-pickle)  
**Scope:** Repository hygiene, env/docs/config, CI, deployment preparation, verification. No new product features, no DB/AI, no Docker/WSL, no paid services, no commits/pushes/deployments.

## 1. Executive Summary

CampusHub foundation is **functionally buildable and locally verifiable**. The previously fixed Cache Components prerender issue remains fixed, backend API tests pass, and both production builds pass.

This sprint implemented deployment-prep artifacts: env examples, gitignore hygiene for env examples, README/frontend docs, metadata branding, Node/Rust toolchain pinning files, and a GitHub Actions CI workflow. Verification commands all passed locally.

**Deployment readiness verdict:** **Ready with limitations** for initial test deployment (Render backend + Vercel frontend) after committing the intended files and confirming platform toolchain support. **Not ready for production** due missing auth/DB/AI, limited hardening, and cold-start/timeout behavior on free tiers.

## 2. Implementation Plan

| Step | Action | Status |
|---|---|---|
| 1 | Read `docs/audits/foundation-audit.md`, inspect git/env/config state | Verified |
| 2 | Inspect env handling without exposing secrets; confirm Next.js env file location behavior | Verified |
| 3 | Add `frontend/.env.example`, `backend/.env.example` with documented vars and Rust `.env` caveat | Implemented |
| 4 | Fix gitignore rules so env examples are not ignored; verify required ignore/non-ignore checks individually | Implemented / Verified |
| 5 | Update root `README.md`, `frontend/README.md`, and frontend metadata | Implemented |
| 6 | Add toolchain/deployment compatibility config (`.nvmrc`, `frontend/package.json` engines, `rust-toolchain.toml`) | Implemented (not remotely tested) |
| 7 | Add `.github/workflows/ci.yml` with least-privilege, caching, correct working dirs, lockfile installs | Implemented (not remotely tested) |
| 8 | Run npm audit; check cargo-audit availability; document limitation | Verified / Pending tool install |
| 9 | Run full backend/frontend verification sequentially | Verified |
| 10 | Produce deployment readiness report with exact settings and blockers | Implemented |

## 3. Files Created

| File | Purpose |
|---|---|
| `frontend/.env.example` | Documents frontend `BACKEND_URL` for local/dev/deploy; safe placeholder. |
| `backend/.env.example` | Documents `HOST`/`PORT`; explicitly states Rust does not auto-load `.env`. |
| `.github/workflows/ci.yml` | GitHub Actions CI for backend and frontend verification on push/PR. |
| `rust-toolchain.toml` | Pins Rust channel/components for reproducible local/CI builds. |
| `frontend/.nvmrc` | Pins Node 22 for local tooling/CI alignment. |
| `docs/audits/deployment-readiness.md` | This report. |

## 4. Files Modified

| File | Change |
|---|---|
| `frontend/.gitignore` | Added `!.env.example` and `!.env*.example` so env examples can be tracked while real env files remain ignored. |
| `frontend/src/app/layout.tsx` | Updated metadata title/description to CampusHub branding. |
| `frontend/package.json` | Added `"engines": { "node": "22.x" }` for deployment/tooling clarity. |
| `README.md` | Replaced placeholder with full project/deployment/testing documentation. |
| `frontend/README.md` | Replaced create-next-app boilerplate with CampusHub frontend instructions. |

## 5. Explanation of Every Change

- **`frontend/.env.example`**: Provides required `BACKEND_URL` with local default. Prevents secret leakage by keeping real values in ignored `.env.local`.
- **`backend/.env.example`**: Documents `HOST`/`PORT` and Render usage. Includes explicit warning that Rust/Axum does not auto-load `.env` files; no dotenv dependency added.
- **`frontend/.gitignore`**: Previous ` .env*` pattern ignored `frontend/.env.example`. Added negation rules for env examples only; real env files still ignored.
- **`frontend/src/app/layout.tsx`**: Branding-only metadata update (`CampusHub` / `Your academic life, in one place.`). No UI redesign.
- **`frontend/package.json` engines**: Declares Node 22.x to align with Vercel-supported LTS and avoid implicit reliance on local Node 26.8.1.
- **`frontend/.nvmrc`**: Convenience pin for Node 22 in nvm-compatible environments; not a forced local install.
- **`rust-toolchain.toml`**: Uses `stable` with `rustfmt`/`clippy` to improve reproducibility. **Compatibility caveat:** Render native Rust version support must be verified before deployment; adjust channel if Render lags.
- **`.github/workflows/ci.yml`**: Two jobs (backend/frontend), `permissions: contents: read`, concurrency cancellation, working-directory defaults, lockfile caching. Backend runs fmt/check/clippy/test/release build with `--locked`. Frontend runs `npm ci`, ESLint, `tsc --noEmit`, `npm run build` with placeholder `BACKEND_URL`; no live backend required.
- **`README.md` / `frontend/README.md`**: Documents implemented vs planned features, local setup, VS Code terminals, env config, API, tests, deployment, limitations, deferred DB/AI.

## 6. Toolchain Compatibility Findings

| Component | Local (verified) | Deployment target (recommended) | Status | Notes |
|---|---|---|---|---|
| Node.js | v26.8.1 | 22.x LTS | Verified local / Recommended | Vercel docs show Node 24.x default and 22.x/24.x/26.x available; pinning to 22.x is conservative for broad compatibility. Do **not** assume local 26.8.1 is required/supported everywhere. |
| npm | 11.19.0 | npm with lockfile (`npm ci`) | Verified | CI uses `npm ci` for reproducibility. |
| Next.js | 16.5.0 | 16.5.0 | Verified | Cache Components build passes; build independent of live backend. |
| Rust | 1.100.1 | stable (verify Render) | Verified local / Pending Render confirmation | Project uses edition 2024 and Cargo.lock v4. Render native Rust support/version must be verified; `rust-toolchain.toml` may need adjustment. |
| Cargo | 1.100.1 | locked builds | Verified | `--locked` commands pass locally. |

**Official docs checked (web):** Vercel Node.js versions page indicates 22.x/24.x/26.x available (24.x default at time of check). Render native runtimes page confirms Rust is a supported native runtime; exact Rust version should be confirmed in Render dashboard/docs during deployment setup. Next.js env docs confirm `.env*` loading from project root (or parent of `src`), so frontend env belongs in `frontend/`.

## 7. CI Configuration

**File:** `.github/workflows/ci.yml` (Implemented but not remotely tested on GitHub)

- **Triggers:** `push` and `pull_request` to `main`
- **Permissions:** `contents: read`
- **Concurrency:** cancel in-progress for same ref
- **Backend job (ubuntu-latest, `backend/` working dir):**
  - `actions/checkout@v4`
  - `dtolnay/rust-toolchain@stable` with rustfmt, clippy
  - `Swatinem/rust-cache@v2` (workspace `backend -> target`)
  - `cargo fmt --check`
  - `cargo check --locked`
  - `cargo clippy --locked --all-targets -- -D warnings`
  - `cargo test --locked`
  - `cargo build --release --locked`
- **Frontend job (ubuntu-latest, `frontend/` working dir):**
  - `actions/checkout@v4`
  - `actions/setup-node@v4` with `node-version: 22.x`, npm cache, `cache-dependency-path: frontend/package-lock.json`
  - `npm ci`
  - `npx eslint .`
  - `npx tsc --noEmit`
  - `npm run build` with `BACKEND_URL=http://127.0.0.1:8080` placeholder env (no live backend needed)

**Validation:** YAML parsed structurally by review; local equivalent commands passed. Remote GitHub Actions execution is **pending**.

## 8. Local Verification Results with Exit Codes

Commands run sequentially where intensive.

| Command | Dir | Exit | Result |
|---|---|---:|---|
| `git status` | root | 0 | Clean tracked state before changes; untracked foundation files present |
| `git check-ignore -v frontend/.env.local` | root | 0 | Ignored by `frontend/.gitignore:34:.env*` |
| `git check-ignore -v .env.local` | root | 0 | Ignored by `.gitignore:11:.env.*` |
| `git check-ignore -v frontend/node_modules` | root | 0 | Ignored |
| `git check-ignore -v frontend/.next` | root | 0 | Ignored |
| `git check-ignore -v backend/target` | root | 0 | Ignored |
| `git check-ignore -v backend/Cargo.lock` | root | 1 | **Not ignored** (correct) |
| `git check-ignore -v frontend/package-lock.json` | root | 1 | **Not ignored** (correct) |
| `git check-ignore -v frontend/.env.example` | root | 0 | **Not ignored by final rule**; matched negation `frontend/.gitignore:36:!.env*.example` (tracked-able) |
| `npm audit --json` | frontend | 0 | 0 vulnerabilities (info/low/mod/high/critical=0) |
| `cargo audit --version` | backend | 101 | `cargo-audit` not installed; audit not run |
| `npx eslint .` | frontend | 0 | Passed |
| `npx tsc --noEmit` | frontend | 0 | Passed |
| `npm run build` | frontend | 0 | Passed; `/` and `/_not-found` prerendered static; no live backend required |
| `cargo fmt --check` | backend | 0 | Passed |
| `cargo check --locked` | backend | 0 | Passed |
| `cargo clippy --locked --all-targets -- -D warnings` | backend | 0 | Passed |
| `cargo test --locked` | backend | 0 | **2 passed; 0 failed; 0 ignored** |
| `cargo build --release --locked` | backend | 0 | Passed |

## 9. Security Findings

- **Env files:** real `.env.local` files remain ignored. No env secrets exposed in reports. Root `.env.local` exists locally (ignored/untracked); recommend consolidating frontend env into `frontend/.env.local` and removing redundant root file only with user confirmation.
- **Env examples:** created with placeholders only; safe to commit.
- **npm audit:** 0 vulnerabilities reported. Did not run `npm audit fix --force`.
- **cargo-audit:** unavailable (exit 101). **Pending/limitation**. Free alternatives: install `cargo-audit` via `cargo install cargo-audit --locked` (requires approval/network), or run GitHub Actions `rustsec/audit-check` in CI; also monitor RustSec advisories manually.
- **Workflow permissions:** `contents: read` only; no secrets; uses pinned major action versions.
- **Backend exposure:** defaults to `127.0.0.1`; deployment config sets `HOST=0.0.0.0` as required by Render. No auth/rate limiting yet - expected for current stage.
- **Lockfiles:** present and should be committed for reproducible installs/builds.

## 10. Git Repository Status

- **Branch:** `main`, up to date with `origin/main` before modifications.
- **Remote:** `origin https://github.com/MITshreyas/CampusHub.git`.
- **Modified tracked file:** `README.md`.
- **Untracked (intended for review):** `.github/`, `.gitignore`, `backend/`, `docs/`, `frontend/`, `rust-toolchain.toml`.
- **No nested git repos detected** (previous check).
- **No secrets staged/committed**. No commit/push performed.
- **Required ignore checks (individual):**
  - `frontend/.env.local` ignored: **yes** (exit 0)
  - `.env.local` ignored: **yes** (exit 0)
  - `frontend/node_modules` ignored: **yes** (exit 0)
  - `frontend/.next` ignored: **yes** (exit 0)
  - `backend/target` ignored: **yes** (exit 0)
  - `backend/Cargo.lock` NOT ignored: **confirmed** (exit 1)
  - `frontend/package-lock.json` NOT ignored: **confirmed** (exit 1)
  - `frontend/.env.example` NOT ignored: **confirmed trackable** (exit 0 via negation rule `!.env*.example`)

## 11. Exact Render Deployment Settings

**Target:** Render Web Service (native Rust runtime) - verify current Render docs/dashboard before creation.

| Setting | Value |
|---|---|
| Service name | `campushub-api` |
| Service type | Web Service |
| Environment/runtime | Rust (native) |
| Root directory | `backend` |
| Build command | `cargo build --release --locked` |
| Start command | `./target/release/backend` |
| Health check path | `/api/health` |
| Environment variable | `HOST=0.0.0.0` |
| Port | Use Render-provided `PORT` (app already reads `PORT`) |
| Plan | Free (testing only) |

**Verified in code:** `backend/Cargo.toml` package name is `backend`, producing `target/release/backend`; `main.rs` reads `HOST`/`PORT` with defaults `127.0.0.1:8080`.

**Caveats:** Confirm Render native Rust supports edition 2024 / lockfile v4 / Rust 1.100+; if not, adjust `rust-toolchain.toml` and CI toolchain to a supported stable version. Free instances spin down; cold starts expected.

## 12. Exact Vercel Deployment Settings

**Target:** Vercel project for eligible personal testing - verify current Vercel docs/dashboard before creation.

| Setting | Value |
|---|---|
| Framework preset | Next.js |
| Root directory | `frontend` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output | Next.js default |
| Node.js version | 22.x (set via project setting / `engines` / `.nvmrc` alignment) |
| Environment variable | `BACKEND_URL=https://<deployed-backend>.onrender.com` |

**Notes:** `BACKEND_URL` is server-side only (no `NEXT_PUBLIC_`). Production build succeeds without live backend (verified). Runtime health fetch may timeout on Render cold start.

## 13. Free-Tier Restrictions

### Render (Free)
- Service may spin down after inactivity; first request can take significant cold-start time.
- Limited CPU/RAM; build/start times may be slower.
- Free instance hours/bandwidth limits apply per Render plan; verify current quotas.
- No Docker allowed by project constraint; native Rust runtime required.

### Vercel (Hobby/Free, eligible personal use)
- Intended for personal/non-commercial eligible use; verify current Vercel Hobby terms before commercial use.
- Serverless/function limits, bandwidth, build minutes, and invocation constraints apply.
- Node version availability follows Vercel supported list; pin to supported LTS.

### GitHub Actions
- Free for public repos; private repos have monthly minute/storage quotas. Workflow is lightweight (two jobs) to minimize usage.

## 14. Remaining Blockers

| Blocker | Severity | Status | Owner/action |
|---|---|---|---|
| Foundation files untracked/not committed | High | Pending | User review, then `git add`/commit with approval |
| Render Rust toolchain/edition 2024 compatibility not confirmed on actual platform | High | Pending | Verify in Render before first deploy; adjust `rust-toolchain.toml` if needed |
| Vercel Node 22.x setting confirmation in project UI | Medium | Pending | Set Node.js version in Vercel project settings during import |
| `cargo-audit` unavailable locally | Medium | Pending | Install with approval or add RustSec CI check |
| CI not executed on GitHub | Medium | Pending | Push/PR after approval to observe remote run |
| Render cold start vs 5s frontend timeout can show disconnected state | Medium | Recommended | Consider increasing timeout to 10-15s or improving UX messaging; no aggressive retries/keep-alive |
| No auth/DB/rate limiting/CORS hardening | High (production) | Deferred | Planned future work |

## 15. Recommended Git Commit Message

```text
chore: prepare CampusHub for CI and test deployment

- add frontend/backend env examples and document Rust env behavior
- fix gitignore to allow env example files while keeping secrets ignored
- update README/frontend docs and CampusHub metadata
- add Node/Rust toolchain pins and GitHub Actions CI workflow
- add deployment readiness audit report
```

## 16. Final Deployment Readiness Verdict

**Verdict: Ready with limitations** for initial free-tier test deployment.

- **Verified:** local backend/frontend checks pass, build independent of live backend, env/ignore hygiene, CI workflow config present, docs/settings prepared.
- **Implemented but not remotely tested:** GitHub Actions workflow, Render/Vercel platform-specific toolchain behavior.
- **Pending:** commit reviewed files, confirm Render Rust support, confirm Vercel Node/project settings, remote CI run, optional cargo-audit/RustSec.
- **Recommended:** increase backend health fetch tolerance for cold starts; add CI status badge after remote run; add `rust-toolchain.toml` validation in Render.

**Not ready for production** until auth, persistent DB, observability, security hardening, and deployment validation are complete.