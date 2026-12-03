# CampusHub

CampusHub is a student operating system for college and university students, starting with Nepal-focused academic workflows. The goal is to bring academics, planning, resources, and student support into one coherent workspace.

> **Status:** Application foundation stage (pre-feature). This repository contains a working Next.js frontend, a Rust/Axum backend health API, local development configuration, and deployment/CI preparation. Core product features are intentionally not implemented yet.

## Product Vision

CampusHub is planned to support:

- Student dashboard and academic workspace
- Subject management and syllabus tracking
- Academic resource library and assignment management
- Study planner and examination preparation
- Student community and academic analytics
- Document-grounded AI assistant (RAG) with local/open models

## Current Implementation Status

### Implemented (verified)

- **Frontend (Next.js 16 / TypeScript / Tailwind / App Router)**: landing page with static shell and dynamic backend status card.
- **Backend (Rust / Axum / Tokio)**: `GET /` and `GET /api/health` endpoints with configurable `HOST`/`PORT`.
- **Frontend-backend integration**: server-side health fetch via `BACKEND_URL`, `cache: "no-store"`, 5s timeout, graceful disconnected/missing-config state.
- **Cache Components compatibility**: backend status is rendered inside `<Suspense>` so production build does not require a live backend.
- **Automated backend tests**: two API tests for home and health endpoints.
- **CI workflow**: GitHub Actions workflow for backend and frontend verification (`.github/workflows/ci.yml`).
- **Deployment docs/config prep**: env examples, toolchain pinning files, deployment readiness report.

### Planned / deferred (not implemented)

- Authentication and user accounts
- PostgreSQL + SQLx persistence, migrations, pgvector
- Ollama/Qwen3 4B/local embedding model/RAG pipeline
- Dashboard, subjects, syllabus, resources, assignments, planner, community, analytics
- Production hardening (rate limiting, CORS policy for browser clients, observability, security headers review beyond defaults)

## Technology Stack

| Layer | Current | Planned |
|---|---|---|
| Frontend | Next.js 16.5.0, React 19.3.1, TypeScript, Tailwind CSS 4.3.3, App Router | Feature UI, auth, data fetching, design system evolution |
| Backend | Rust 1.100.1, Axum 0.8, Tokio, Serde, REST API | Auth, domain APIs, DB access, AI/RAG services |
| Data/AI | Deferred | PostgreSQL, SQLx, pgvector, Ollama, Qwen3 4B, local embeddings, RAG |
| Tooling | npm, Cargo, ESLint, TypeScript, GitHub Actions | Expanded CI/CD, deployment environments |

## Repository Structure

```text
CampusHub/
├── .github/workflows/ci.yml        # CI verification for backend/frontend
├── backend/                        # Rust Axum API
│   ├── .env.example                # Backend env documentation (Rust does not auto-load .env)
│   ├── Cargo.toml
│   ├── Cargo.lock
│   └── src/main.rs
├── docs/
│   └── audits/
│       ├── foundation-audit.md
│       └── deployment-readiness.md
├── frontend/                       # Next.js App Router app
│   ├── .env.example
│   ├── .nvmrc
│   ├── package.json
│   ├── package-lock.json
│   └── src/app/
│       ├── layout.tsx
│       ├── page.tsx
│       └── globals.css
├── rust-toolchain.toml             # Reproducible Rust toolchain for CI/dev
└── README.md
```

## Local Installation

### Prerequisites

- **Node.js 22.x LTS** (recommended for deployment compatibility; local dev may work on newer versions, but verify before deploying)
- **npm** (lockfile-based installs supported)
- **Rust stable toolchain** with `rustfmt` and `clippy` (see `rust-toolchain.toml`)
- **Git**

### Clone

```powershell
git clone https://github.com/MITshreyas/CampusHub.git
cd CampusHub
```

### Environment Configuration

#### Frontend (`frontend/.env.local`)

Next.js reads env files from the **frontend project directory**. Create `frontend/.env.local` (or copy from example):

```powershell
Copy-Item frontend\.env.example frontend\.env.local
```

`frontend/.env.example`:

```env
BACKEND_URL=http://127.0.0.1:8080
```

#### Backend (shell/process environment variables)

The Rust backend reads `HOST` and `PORT` from process environment variables using `std::env`. **Rust does not automatically load `.env` files.** `backend/.env.example` is documentation only unless explicit dotenv support is added.

Defaults when unset:
- `HOST=127.0.0.1`
- `PORT=8080`

For cloud deployment (Render), set `HOST=0.0.0.0` and use the platform-provided `PORT`.

## Running Locally (VS Code Integrated Terminal)

Open two VS Code integrated terminals (PowerShell) at the repository root.

### Terminal 1 — Backend

```powershell
cd backend
cargo run
```

Expected output includes:
- `CampusHub backend is running!`
- `Server: http://127.0.0.1:8080`

### Terminal 2 — Frontend

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000. The System Status card should show **Rust backend connected** when the backend is running.

## API Endpoint Documentation

Base URL (local): `http://127.0.0.1:8080`

| Method | Path | Description | Response |
|---|---|---|---|
| GET | `/` | Welcome message | Plain text: `Welcome to CampusHub API!` |
| GET | `/api/health` | Health/status JSON | JSON object (see below) |

### `GET /api/health` response

```json
{
  "status": "online",
  "service": "CampusHub API",
  "version": "0.1.0",
  "backend": "Rust + Axum",
  "database": "pending",
  "ai": "deferred"
}
```

## Testing Commands

Run commands sequentially on resource-constrained machines.

### Backend

```powershell
cd backend
cargo fmt --check
cargo check --locked
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
cargo build --release --locked
```

### Frontend

```powershell
cd frontend
npm ci
npx eslint .
npx tsc --noEmit
npm run build
```

## Deployment Instructions

Detailed settings and verification status are in `docs/audits/deployment-readiness.md`.

### Render (Backend)

- **Service:** Web Service
- **Root directory:** `backend`
- **Build command:** `cargo build --release --locked`
- **Start command:** `./target/release/backend`
- **Health check path:** `/api/health`
- **Env vars:** `HOST=0.0.0.0`, `PORT` provided by Render
- **Note:** Free tier may cold-start/spin down; verify Rust toolchain support for edition 2024/lockfile v4.

### Vercel (Frontend)

- **Project root:** `frontend`
- **Install command:** `npm ci`
- **Build command:** `npm run build`
- **Env var:** `BACKEND_URL=https://<your-render-backend>.onrender.com`
- **Node.js:** use supported LTS (22.x recommended/configured). Do not assume local Node 26.x is supported.
- **Note:** Frontend build does not require a live backend; runtime status fetch may show disconnected during backend cold starts.

## Future Database and AI Integrations

These are planned and **not implemented**:

- PostgreSQL for persistent data
- SQLx for typed async database access
- pgvector for embeddings
- Ollama local runtime with Qwen3 4B
- Local embedding model and document-grounded RAG pipeline

## Current Limitations

- No authentication/authorization
- No persistent database
- No AI/RAG features
- No rate limiting/CORS hardening for browser-direct API access
- Single-page foundation UI; no product features yet
- Render free tier cold starts can delay first backend response; frontend currently uses a 5s timeout and shows disconnected state gracefully
- Local Node 26.x may differ from deployment-supported LTS; follow configured deployment Node version
