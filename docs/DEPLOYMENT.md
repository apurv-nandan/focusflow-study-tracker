# FocusFlow Production Deployment Guide

## Architecture Summary

| Layer    | Technology                                  | Target Host | Build / Start                                                                                | Output / Storage                                                             |
| -------- | ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS | Vercel      | `npm run build --workspace=client`                                                           | `client/dist` + browser IndexedDB (`focusflow_db`) + `localStorage`          |
| Backend  | Node.js + Express + TypeScript              | Render      | Build: `npm install --include=dev && npm run build --workspace=server`<br>Start: `npm start` | Persistent SQLite (`better-sqlite3`) at `DB_PATH` (`/var/data/focusflow.db`) |
| CI/CD    | GitHub Actions                              | GitHub      | `.github/workflows/deploy.yml`                                                               | Runs `typecheck`, `lint`, `test`, `build` before deploy                      |

---

## 1. Environment Variables

Never commit real `.env` files. Set these values directly in Vercel, Render, and GitHub Actions.

### Frontend (Vercel Project Settings → Environment Variables)

| Variable                | Description                                                     | Example Production Value                                                   |
| ----------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `VITE_API_URL`          | Base URL of the Render Express API (no trailing slash required) | `https://focusflow-api.onrender.com`                                       |
| `VITE_GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Web Client ID                            | `482747686086-es3r0ejfnotvlc354sjdchg0sq7kj3vs.apps.googleusercontent.com` |

### Backend (Render Service → Environment)

| Variable           | Required | Description                                                                  | Example Production Value                                                              |
| ------------------ | -------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `NODE_ENV`         | Yes      | Enables HTTPS `SameSite=None; Secure` session cookies and production logging | `production`                                                                          |
| `PORT`             | Auto     | Port injected by Render (defaults to `4000`)                                 | `4000` (or Render default)                                                            |
| `DB_PATH`          | Yes      | Path to SQLite database file on persistent disk                              | `/var/data/focusflow.db`                                                              |
| `CLIENT_ORIGIN`    | Yes      | Comma-separated allowed frontend origins for CORS (`credentials: true`)      | `https://your-app.vercel.app` (or `https://your-app.vercel.app,https://*.vercel.app`) |
| `SESSION_SECRET`   | Yes      | Random >= 32-char HMAC secret for signed HTTP-only session cookies           | Generated 64-hex secret                                                               |
| `ADMIN_LOGIN_ID`   | Yes      | Admin username for `/login`                                                  | `admin`                                                                               |
| `ADMIN_EMAIL`      | Yes      | Admin email for `/login`                                                     | `admin@focusflow.local`                                                               |
| `ADMIN_PASSWORD`   | Yes      | Strong admin password (>= 8 chars)                                           | Set strong password in Render                                                         |
| `GOOGLE_CLIENT_ID` | Optional | Must match `VITE_GOOGLE_CLIENT_ID` for server-side ID token verification     | `482747686086-es3r0ejfnotvlc354sjdchg0sq7kj3vs.apps.googleusercontent.com`            |

> **SQLite Persistence Note on Render:** `render.yaml` attaches a 1 GB persistent disk at `/var/data` (`DB_PATH=/var/data/focusflow.db`) so accounts, sessions, subjects, tasks, and notes survive Render restarts and deploys. Render Persistent Disks require the **Starter** plan (`$7/mo`). If testing on Render's **Free** tier (which does not support Persistent Disks), remove the `disk:` block and set `DB_PATH=/tmp/focusflow.db` — data will reset when the free container restarts/redeploys.

### GitHub Actions (Repository Settings → Secrets & Variables → Actions)

Optional secrets to enable automated CLI/webhook deploys from `.github/workflows/deploy.yml` on `main` pushes:

- **Secrets**: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `RENDER_DEPLOY_HOOK_URL`
- **Variables**: `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`

---

## 2. Step-by-Step Deployment

### A. Deploy Backend on Render

1. Open **Render Dashboard → New → Blueprint** (or **New → Web Service**) and connect `apurv-nandan/focusflow-study-tracker`.
2. If using a Web Service manually instead of `render.yaml`:
   - **Root Directory**: `.` (repository root)
   - **Build Command**: `npm install --include=dev && npm run build --workspace=server`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
   - **Persistent Disk**: Mount `/var/data` (1 GB) and set `DB_PATH=/var/data/focusflow.db`.
3. Add the backend environment variables (`NODE_ENV`, `CLIENT_ORIGIN`, `SESSION_SECRET`, `ADMIN_PASSWORD`, `GOOGLE_CLIENT_ID`, etc.). Set `CLIENT_ORIGIN` to your Vercel URL once created.
4. Deploy and confirm `GET https://<your-render-service>.onrender.com/health` returns `{"success":true,"data":{"status":"ok","storage":"sqlite",...}}`.

### B. Deploy Frontend on Vercel

1. Open **Vercel Dashboard → Add New → Project** and import `apurv-nandan/focusflow-study-tracker`.
2. Keep **Root Directory** as `.` (repository root) so `vercel.json` builds the workspace cleanly (`npm run build --workspace=client` -> `client/dist`) and serves SPA rewrites.
3. Add Environment Variables:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com`
   - `VITE_GOOGLE_CLIENT_ID` = your Google Web Client ID
4. Deploy, copy your production URL (`https://<your-app>.vercel.app`), and set it as `CLIENT_ORIGIN` in Render.

### C. Configure Google Cloud Console OAuth 2.0

1. Go to **Google Cloud Console → APIs & Services → Credentials** and edit your Web Application OAuth 2.0 Client (`482747686086-es3r0ejfnotvlc354sjdchg0sq7kj3vs.apps.googleusercontent.com`).
2. Add your production Vercel domain (and localhost if keeping local dev working):
   - **Authorized JavaScript origins**:
     - `https://<your-app>.vercel.app`
     - `http://localhost:5173`
   - **Authorized redirect URIs**:
     - `https://<your-app>.vercel.app`
     - `http://localhost:5173`
3. Save and allow a few minutes for Google OAuth propagation.
