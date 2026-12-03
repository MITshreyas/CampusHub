# CampusHub Frontend

This directory contains the Next.js (App Router) frontend for CampusHub.

## Local Development

1. Copy environment example:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Install dependencies:
   ```powershell
   npm ci
   ```
3. Start dev server:
   ```powershell
   npm run dev
   ```

Open http://localhost:3000.

## Environment Variables

- `BACKEND_URL` (server-side): Base URL for the Rust backend, e.g. `http://127.0.0.1:8080`.

Next.js loads env files from this `frontend/` directory. Do not commit `.env.local`.

## Scripts

- `npm run dev` - start development server
- `npm run lint` - run ESLint
- `npm run build` - production build
- `npm run start` - start production server

## Deployment Notes

- Recommended Vercel root directory: `frontend`
- Install command: `npm ci`
- Build command: `npm run build`
- Set `BACKEND_URL` to the deployed backend HTTPS URL
- The production build is designed to succeed without a live backend; backend status is fetched at runtime inside a Suspense boundary.
