<div align="center">
  <img src="./public/focusflow-banner.svg" alt="FocusFlow Banner" width="100%" />
</div>

# FocusFlow — Minimalist Focus & Study Tracker

**FocusFlow** is an Apple-inspired, distraction-free focus and study companion built with **React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts**, and an **Express.js + TypeScript + SQLite (`better-sqlite3`)** backend.

It works seamlessly **online and offline with zero authentication**: the Express API persists data permanently in SQLite (`focusflow.db`), while **IndexedDB** (`focusflow_db`) and **`localStorage`** provide instant offline resilience and timer recovery across page refreshes and browser sleep.

---

## Architecture

```text
┌───────────────────────────────────────────────────────────────────┐
│                      React 19 Client (/client)                    │
│  Pages (Lazy) ─► Contexts (Timer / Settings / StudyData)          │
│                        │                                          │
│                        ▼                                          │
│               studyRepository (Service Layer)                     │
│                ├──► Express API (/api/*) [Primary Sync]           │
│                └──► IndexedDB (dbService v3) [Offline Fallback]   │
│               localStorage [Preferences & Timer Recovery]         │
└───────────────────────────────────────────────────────────────────┘
                          │  HTTP / JSON (Vite Proxy -> :4000)
                          ▼
┌───────────────────────────────────────────────────────────────────┐
│                 Express + TypeScript API (/server)                │
│  Routes ─► Validation & Error Middleware ─► Controllers           │
│                                                  │                │
│                                                  ▼                │
│                        SqliteStorageService ─► focusflow.db       │
│                  (users, sessions, subjects, tasks, notes,        │
│                              settings, goals)                     │
└───────────────────────────────────────────────────────────────────┘
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for details.

---

## Features

- **Calming Dashboard**: Today's Pomodoro sessions, focus time, current streak, tasks completed, Quick Start button, recent activity, and animated weekly progress chart.
- **Drift-Free Pomodoro Timer**: Pomodoro (25m), Short Break (5m), and Long Break (15m) with wall-clock `endTime - Date.now()` tracking (accurate across background tabs and laptop sleep), automatic `localStorage` refresh persistence, single-interval safety, Web Audio completion chime, Desktop Notifications, motivational quotes, **Fullscreen Focus Mode**, and a persistent **Floating Timer Widget**.
- **Topic / Syllabus Tracker**: Hierarchical `Subject → Topic → Subtopic` organization with checkboxes, progress bars, completion percentages, expand/collapse, instant search, and drag-and-drop reordering.
- **Daily Study Planner**: Plan daily tasks with estimated duration, priority (`High`, `Medium`, `Low`), status (`Pending`, `Completed`, `Missed`), and live daily completion progress.
- **Permanent Session History**: Logs every completed Pomodoro with date, start/end time, duration, subject, topic, and editable notes across SQLite and IndexedDB.
- **Analytics Dashboard (Recharts)**: Daily focus hours, weekly focus time, 6-month trend, most studied subject, syllabus completion %, Pomodoro subject distribution, current & longest streaks, and a 91-day consistency heatmap.
- **Offline Ambient Soundscapes**: Built-in Web Audio synthesized soundscapes (**Rain, Forest, Cafe, White Noise, Ocean, Fireplace, Keyboard Sounds**) with volume slider, loop toggle, and remembered selection.
- **Sanitized Markdown Study Notes**: Powered by `react-markdown` + `rehype-sanitize` with Split/Edit/Preview modes, debounced autosave (flushed on note switch), tag filtering, and full-text search.
- **Goals & Celebrations**: Daily, weekly, and monthly targets with animated SVG progress rings and confetti celebrations when your daily goal is completed.
- **Settings & Backup**: Light / Dark / System theme modes, custom accent color picker, timer & notification toggles, schema-validated JSON export/import, and reset.
- **PWA & Keyboard Shortcuts**: Offline fallback page (`/offline.html`), versioned Service Worker cache (`focusflow-cache-v2`), lazy-loaded routes, Error Boundaries, and shortcuts (`Ctrl+Space`, `Ctrl+N`, `Ctrl+K`).

---

## Screenshots

| Dashboard                                                  | Pomodoro Focus Mode                                |
| ---------------------------------------------------------- | -------------------------------------------------- |
| ![Dashboard Placeholder](./docs/screenshots/dashboard.png) | ![Timer Placeholder](./docs/screenshots/timer.png) |

| Syllabus Tracker                                         | Analytics & Heatmap                                        |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| ![Syllabus Placeholder](./docs/screenshots/syllabus.png) | ![Analytics Placeholder](./docs/screenshots/analytics.png) |

_(Add your captured screenshots to `docs/screenshots/` before publishing.)_

---

## Installation & Setup

### Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`

### Install Dependencies

```bash
git clone https://github.com/apurv-nandan/focusflow-study-tracker.git
cd focusflow-study-tracker
npm install
```

### Environment Variables

Copy `.env.example` if you want to customize ports, SQLite DB location, or CORS origins:

| Variable                | Default                                       | Description                                              |
| ----------------------- | --------------------------------------------- | -------------------------------------------------------- |
| `PORT`                  | `4000`                                        | Express server port                                      |
| `DB_PATH`               | `./data/focusflow.db`                         | SQLite database file path (`:memory:` for tests)         |
| `CLIENT_ORIGIN`         | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins                     |
| `SESSION_SECRET`        | Auto-generated CSPRNG key                     | HMAC-SHA256 signing secret (`>= 32` chars in production) |
| `ADMIN_LOGIN_ID`        | `admin`                                       | Default administrator Login ID                           |
| `ADMIN_PASSWORD`        | Auto-generated 1-time secret                  | Strong admin password (auto-logged on 1st boot if unset) |
| `GOOGLE_CLIENT_ID`      | `""`                                          | Google OAuth 2.0 Client ID verified on `/auth/google`    |
| `VITE_GOOGLE_CLIENT_ID` | `""`                                          | Public Google Client ID for Google Identity Services UI  |
| `VITE_API_URL`          | `/api`                                        | Frontend API base URL                                    |

---

## Running & Testing

```bash
# Run both Frontend (Vite :5173) and Backend (Express :4000)
npm run dev

# Run Frontend or Backend individually
npm run dev:client
npm run dev:server

# Run all unit & integration tests (Jest + Supertest & Vitest + RTL)
npm test

# Typecheck, Lint, and Production Build
npm run typecheck
npm run lint
npm run build
```

---

## API Documentation

Every API endpoint returns a consistent JSON envelope: `{ success: boolean, data: T | null, error: { message, statusCode } | null }`. See [docs/API.md](./docs/API.md) for payloads and validation rules.

- `GET /health` — Service & SQLite health check
- `GET /settings`, `POST /settings` — User settings
- `GET /sessions`, `POST /sessions`, `PUT /sessions/:id`, `DELETE /sessions/:id` — Focus sessions
- `GET /subjects`, `POST /subjects`, `PUT /subjects/:id`, `DELETE /subjects/:id` — Syllabus subjects & topics
- `GET /tasks`, `POST /tasks`, `PUT /tasks/:id`, `DELETE /tasks/:id` — Daily study planner tasks
- `GET /notes`, `POST /notes`, `PUT /notes/:id`, `DELETE /notes/:id` — Study notes
- `GET /goals`, `POST /goals` — Focus goals
- `GET /analytics` — Aggregated focus streaks, trends, and heatmap

---

## Future Roadmap

- Multi-user authentication & JWT session support utilizing the `users` SQLite table
- Two-way conflict resolution / offline sync queue when reconnecting after long offline edits
- Calendar `.ics` export for planned study blocks
- Spaced-repetition reminders inside the Syllabus Tracker

---

## License

Licensed under the [MIT License](./LICENSE).
